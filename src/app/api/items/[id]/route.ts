import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  HttpError,
  ownedLocationIds,
  parseAmount,
  parseId,
  parseIdList,
  parseName,
  withOrg,
} from "@/lib/org";

type Ctx = { params: Promise<{ id: string }> };

async function findItem(orgId: string, ctx: Ctx) {
  const id = parseId((await ctx.params).id);
  const item = await prisma.item.findFirst({ where: { id, orgId } });
  if (!item) throw new HttpError(404, "Item not found");
  return item;
}

export function PATCH(req: NextRequest, ctx: Ctx) {
  return withOrg(async (orgId) => {
    const item = await findItem(orgId, ctx);
    const body = await req.json();
    const data: { name?: string; category?: string; price?: number; par?: number } = {};
    if (body.name !== undefined) data.name = parseName(body.name);
    if (body.category !== undefined)
      data.category = parseName(body.category, "Category");
    if (body.price !== undefined) data.price = parseAmount(body.price, "Price");
    if (body.par !== undefined) data.par = parseAmount(body.par, "Par");
    const requested = parseIdList(body.locationIds);

    await prisma.$transaction(async (tx) => {
      await tx.item.update({ where: { id: item.id }, data });
      if (requested) {
        const wanted = await ownedLocationIds(orgId, requested);
        // Removing a location drops that location's count for this item.
        await tx.inventory.deleteMany({
          where: { itemId: item.id, locationId: { notIn: wanted } },
        });
        await tx.inventory.createMany({
          data: wanted.map((locationId) => ({
            itemId: item.id,
            locationId,
            quantity: 0,
          })),
          skipDuplicates: true,
        });
      }
    });
    return NextResponse.json({ id: item.id });
  });
}

export function DELETE(_req: NextRequest, ctx: Ctx) {
  return withOrg(async (orgId) => {
    const item = await findItem(orgId, ctx);
    await prisma.item.delete({ where: { id: item.id } });
    return NextResponse.json({ deleted: item.id });
  });
}

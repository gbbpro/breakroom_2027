import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { HttpError, parseAmount, parseId, withOrg } from "@/lib/org";
import type { LocationInventory } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

async function findLocation(orgId: string, ctx: Ctx) {
  const id = parseId((await ctx.params).id);
  const location = await prisma.location.findFirst({ where: { id, orgId } });
  if (!location) throw new HttpError(404, "Location not found");
  return location;
}

export function GET(_req: NextRequest, ctx: Ctx) {
  return withOrg(async (orgId) => {
    const location = await findLocation(orgId, ctx);
    const inventory = await prisma.inventory.findMany({
      where: { locationId: location.id },
      include: { item: true },
      orderBy: [{ item: { category: "asc" } }, { item: { name: "asc" } }],
    });
    const result: LocationInventory = {
      id: location.id,
      name: location.name,
      countedAt: location.countedAt?.toISOString() ?? null,
      inventory: inventory.map((inv) => ({
        itemId: inv.itemId,
        quantity: inv.quantity,
        item: {
          id: inv.item.id,
          name: inv.item.name,
          category: inv.item.category,
          price: Number(inv.item.price),
        },
      })),
    };
    return NextResponse.json(result);
  });
}

export function PUT(req: NextRequest, ctx: Ctx) {
  return withOrg(async (orgId) => {
    const location = await findLocation(orgId, ctx);
    const { updates } = await req.json();
    if (!Array.isArray(updates)) throw new HttpError(400, "updates must be a list");
    const parsed = updates.map((u: { itemId: unknown; quantity: unknown }) => {
      if (!Number.isInteger(u?.itemId)) throw new HttpError(400, "Invalid item");
      return { itemId: u.itemId as number, quantity: parseAmount(u.quantity, "Quantity") };
    });
    // Only rows that already exist for this location (and so this org) are updated.
    const results = await prisma.$transaction([
      ...parsed.map(({ itemId, quantity }) =>
        prisma.inventory.updateMany({
          where: { locationId: location.id, itemId },
          data: { quantity },
        }),
      ),
      prisma.location.update({
        where: { id: location.id },
        data: { countedAt: new Date() },
      }),
    ]);
    return NextResponse.json({
      updated: results
        .slice(0, parsed.length)
        .reduce((n, r) => n + (r as { count: number }).count, 0),
    });
  });
}

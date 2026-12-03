import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { HttpError, currentUserName, parseAmount, parseId, withOrg } from "@/lib/org";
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
        par: inv.par,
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
  return withOrg(async (orgId, userId) => {
    const location = await findLocation(orgId, ctx);
    const { updates } = await req.json();
    if (!Array.isArray(updates)) throw new HttpError(400, "updates must be a list");
    const parsed = new Map<number, number>();
    for (const u of updates as { itemId: unknown; quantity: unknown }[]) {
      if (!Number.isInteger(u?.itemId)) throw new HttpError(400, "Invalid item");
      parsed.set(u.itemId as number, parseAmount(u.quantity, "Quantity"));
    }
    const userName = await currentUserName();

    const updated = await prisma.$transaction(async (tx) => {
      // Only rows that already exist for this location (and so this org) are touched.
      const rows = await tx.inventory.findMany({
        where: { locationId: location.id, itemId: { in: [...parsed.keys()] } },
        include: { item: { select: { name: true } } },
      });
      const changes = [];
      for (const row of rows) {
        const after = parsed.get(row.itemId)!;
        await tx.inventory.update({
          where: { id: row.id },
          // Back at par means the ordered stock arrived, so moves can be suggested again.
          data: { quantity: after, ...(after >= row.par ? { orderInstead: false } : {}) },
        });
        if (after !== row.quantity)
          changes.push({ itemName: row.item.name, before: row.quantity, after });
      }
      await tx.location.update({
        where: { id: location.id },
        data: { countedAt: new Date() },
      });
      await tx.activity.create({
        data: {
          orgId,
          type: "count",
          userId,
          userName,
          locationId: location.id,
          locationName: location.name,
          changes,
        },
      });
      return rows.length;
    });
    return NextResponse.json({ updated });
  });
}

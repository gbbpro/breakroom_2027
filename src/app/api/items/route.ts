import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  ownedLocationIds,
  parseAmount,
  parseIdList,
  parseName,
  withOrg,
} from "@/lib/org";
import type { ItemSummary } from "@/lib/types";

const round2 = (n: number) => Math.round(n * 100) / 100;

export function GET() {
  return withOrg(async (orgId) => {
    const items = await prisma.item.findMany({
      where: { orgId },
      include: { inventory: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    const result: ItemSummary[] = items.map((item) => {
      const price = Number(item.price);
      const total = item.inventory.reduce((sum, inv) => sum + inv.quantity, 0);
      const order = Math.max(0, round2(item.par - total));
      return {
        id: item.id,
        name: item.name,
        category: item.category,
        price,
        par: item.par,
        total,
        value: round2(total * price),
        order,
        orderCost: round2(Math.ceil(order) * price),
        belowPar: item.par > 0 && total < item.par,
        locationIds: item.inventory.map((inv) => inv.locationId),
        byLocation: item.inventory.map((inv) => ({
          locationId: inv.locationId,
          quantity: inv.quantity,
        })),
      };
    });
    return NextResponse.json(result);
  });
}

export function POST(req: NextRequest) {
  return withOrg(async (orgId) => {
    const body = await req.json();
    const name = parseName(body.name);
    const category = parseName(body.category, "Category");
    const price = parseAmount(body.price ?? 0, "Price");
    const par = parseAmount(body.par ?? 0, "Par");
    // Default: stock the new item at every location.
    const requested = parseIdList(body.locationIds);
    const locationIds = requested
      ? await ownedLocationIds(orgId, requested)
      : (
          await prisma.location.findMany({
            where: { orgId },
            select: { id: true },
          })
        ).map((l) => l.id);

    const item = await prisma.item.create({
      data: {
        orgId,
        name,
        category,
        price,
        par,
        inventory: {
          create: locationIds.map((locationId) => ({ locationId, quantity: 0 })),
        },
      },
    });
    return NextResponse.json({ id: item.id }, { status: 201 });
  });
}

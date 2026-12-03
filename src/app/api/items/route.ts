import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  ownedLocationIds,
  parseAmount,
  parseLocationPars,
  parseName,
  withOrg,
} from "@/lib/org";
import { planItem } from "@/lib/rebalance";
import type { ItemSummary } from "@/lib/types";

const round2 = (n: number) => Math.round(n * 100) / 100;

export function GET() {
  return withOrg(async (orgId) => {
    const items = await prisma.item.findMany({
      where: { orgId },
      include: { inventory: { orderBy: { locationId: "asc" } } },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    const result: ItemSummary[] = items.map((item) => {
      const price = Number(item.price);
      const total = round2(item.inventory.reduce((sum, inv) => sum + inv.quantity, 0));
      const par = round2(item.inventory.reduce((sum, inv) => sum + inv.par, 0));
      const { moves, shortAfterMoves } = planItem(item.inventory);
      const order = Math.ceil(shortAfterMoves - 1e-9);
      return {
        id: item.id,
        name: item.name,
        category: item.category,
        price,
        par,
        total,
        value: round2(total * price),
        order,
        orderCost: round2(order * price),
        belowPar: item.inventory.some((inv) => inv.quantity < inv.par),
        locationIds: item.inventory.map((inv) => inv.locationId),
        byLocation: item.inventory.map((inv) => ({
          locationId: inv.locationId,
          quantity: inv.quantity,
          par: inv.par,
        })),
        moves,
        orderInstead: item.inventory
          .filter((inv) => inv.orderInstead && inv.quantity < inv.par)
          .map((inv) => inv.locationId),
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
    // Default: stock the new item at every location with no par set.
    const requested = parseLocationPars(body.locations);
    let locations: { locationId: number; par: number }[];
    if (requested) {
      const owned = new Set(
        await ownedLocationIds(orgId, requested.map((l) => l.locationId)),
      );
      locations = requested.filter((l) => owned.has(l.locationId));
    } else {
      locations = (
        await prisma.location.findMany({ where: { orgId }, select: { id: true } })
      ).map((l) => ({ locationId: l.id, par: 0 }));
    }

    const item = await prisma.item.create({
      data: {
        orgId,
        name,
        category,
        price,
        inventory: {
          create: locations.map(({ locationId, par }) => ({ locationId, par, quantity: 0 })),
        },
      },
    });
    return NextResponse.json({ id: item.id }, { status: 201 });
  });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { HttpError, isUniqueViolation, parseName, withOrg } from "@/lib/org";
import type { LocationSummary } from "@/lib/types";

export function GET() {
  return withOrg(async (orgId) => {
    const locations = await prisma.location.findMany({
      where: { orgId },
      include: { inventory: { include: { item: { select: { price: true } } } } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    const result: LocationSummary[] = locations.map((loc) => {
      const value = loc.inventory.reduce(
        (sum, inv) => sum + inv.quantity * Number(inv.item.price),
        0,
      );
      return {
        id: loc.id,
        name: loc.name,
        itemCount: loc.inventory.length,
        value: Math.round(value * 100) / 100,
        lastCounted: loc.countedAt?.toISOString() ?? null,
      };
    });
    return NextResponse.json(result);
  });
}

export function POST(req: NextRequest) {
  return withOrg(async (orgId) => {
    const body = await req.json();
    const name = parseName(body.name);
    // New locations stock every existing item unless told otherwise.
    const items =
      body.addAllItems === false
        ? []
        : await prisma.item.findMany({ where: { orgId }, select: { id: true } });
    try {
      const location = await prisma.location.create({
        data: {
          orgId,
          name,
          inventory: {
            create: items.map((i) => ({ itemId: i.id, quantity: 0 })),
          },
        },
      });
      return NextResponse.json({ id: location.id }, { status: 201 });
    } catch (e) {
      if (isUniqueViolation(e))
        throw new HttpError(409, "A location with that name already exists");
      throw e;
    }
  });
}

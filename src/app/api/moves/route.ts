import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { HttpError, currentUserName, parseWholeNumber, withOrg } from "@/lib/org";

/** Moves whole units of an item from one location to another and logs who did it. */
export function POST(req: NextRequest) {
  return withOrg(async (orgId, userId) => {
    const body = await req.json();
    const { itemId, fromLocationId, toLocationId } = body;
    if (![itemId, fromLocationId, toLocationId].every(Number.isInteger))
      throw new HttpError(400, "itemId, fromLocationId and toLocationId are required");
    if (fromLocationId === toLocationId)
      throw new HttpError(400, "Pick two different locations");
    const quantity = parseWholeNumber(body.quantity, "Quantity");

    const item = await prisma.item.findFirst({
      where: { id: itemId, orgId },
      include: {
        inventory: {
          where: { locationId: { in: [fromLocationId, toLocationId] } },
          include: { location: { select: { name: true } } },
        },
      },
    });
    if (!item) throw new HttpError(404, "Item not found");
    const from = item.inventory.find((i) => i.locationId === fromLocationId);
    const to = item.inventory.find((i) => i.locationId === toLocationId);
    if (!from || !to) throw new HttpError(404, "Both locations must stock this item");
    const userName = await currentUserName();

    await prisma.$transaction(async (tx) => {
      // Guarded decrement: fails if someone else already moved or counted it away.
      const taken = await tx.inventory.updateMany({
        where: { id: from.id, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      });
      if (taken.count === 0)
        throw new HttpError(409, `${from.location.name} no longer has ${quantity} to move`);
      await tx.inventory.update({
        where: { id: to.id },
        data: { quantity: { increment: quantity } },
      });
      await tx.activity.create({
        data: {
          orgId,
          type: "move",
          userId,
          userName,
          itemId: item.id,
          itemName: item.name,
          quantity,
          locationId: fromLocationId,
          locationName: from.location.name,
          toLocationId,
          toLocationName: to.location.name,
        },
      });
    });
    return NextResponse.json({ moved: quantity }, { status: 201 });
  });
}

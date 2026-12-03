import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { HttpError, currentUserName, withOrg } from "@/lib/org";

/**
 * Sets or clears "order instead" for one item at one location. While set, no
 * moves are suggested into that location for the item and its shortfall is
 * added to the order.
 */
export function POST(req: NextRequest) {
  return withOrg(async (orgId, userId) => {
    const { itemId, locationId, orderInstead } = await req.json();
    if (!Number.isInteger(itemId) || !Number.isInteger(locationId))
      throw new HttpError(400, "itemId and locationId are required");
    if (typeof orderInstead !== "boolean")
      throw new HttpError(400, "orderInstead must be true or false");

    const row = await prisma.inventory.findFirst({
      where: { itemId, locationId, item: { orgId } },
      include: {
        item: { select: { name: true } },
        location: { select: { name: true } },
      },
    });
    if (!row) throw new HttpError(404, "That location doesn't stock this item");
    if (row.orderInstead === orderInstead) return NextResponse.json({ orderInstead });

    const userName = await currentUserName();
    await prisma.$transaction([
      prisma.inventory.update({ where: { id: row.id }, data: { orderInstead } }),
      // Only skipping is logged; undoing just restores the suggestion.
      ...(orderInstead
        ? [
            prisma.activity.create({
              data: {
                orgId,
                type: "skip",
                userId,
                userName,
                itemId,
                itemName: row.item.name,
                locationId,
                locationName: row.location.name,
              },
            }),
          ]
        : []),
    ]);
    return NextResponse.json({ orderInstead });
  });
}

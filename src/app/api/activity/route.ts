import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withOrg } from "@/lib/org";
import type { ActivityEntry } from "@/lib/types";

const PAGE_SIZE = 50;

/** Most recent activity first. Pass ?before=<id> to load older entries. */
export function GET(req: NextRequest) {
  return withOrg(async (orgId) => {
    const before = Number(req.nextUrl.searchParams.get("before"));
    const type = req.nextUrl.searchParams.get("type");
    const rows = await prisma.activity.findMany({
      where: {
        orgId,
        ...(Number.isInteger(before) && before > 0 ? { id: { lt: before } } : {}),
        ...(type === "count" ? { type } : type === "move" ? { type: { in: ["move", "skip"] } } : {}),
      },
      orderBy: { id: "desc" },
      take: PAGE_SIZE + 1,
    });
    const entries: ActivityEntry[] = rows.slice(0, PAGE_SIZE).map((r) => ({
      id: r.id,
      type: r.type as ActivityEntry["type"],
      userName: r.userName,
      locationName: r.locationName,
      toLocationName: r.toLocationName,
      itemName: r.itemName,
      quantity: r.quantity,
      changes: (r.changes as ActivityEntry["changes"]) ?? null,
      createdAt: r.createdAt.toISOString(),
    }));
    return NextResponse.json({ entries, hasMore: rows.length > PAGE_SIZE });
  });
}

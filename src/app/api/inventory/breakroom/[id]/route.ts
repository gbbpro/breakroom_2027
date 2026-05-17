import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const breakroomId = parseInt(id);

    const breakroom = await prisma.breakroom.findUnique({
      where: { id: breakroomId },
      include: {
        inventory: {
          include: { item: true },
          orderBy: [{ item: { category: "asc" } }, { item: { name: "asc" } }],
        },
      },
    });

    if (!breakroom) {
      return NextResponse.json(
        { error: "Breakroom not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(breakroom);
  } catch (error) {
    console.error("Error fetching breakroom:", error);
    return NextResponse.json(
      { error: "Failed to fetch breakroom" },
      { status: 500 },
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const breakroomId = parseInt(id);
    const body = await req.json();
    const { updates } = body as {
      updates: { itemId: number; quantity: number }[];
    };

    const results = await Promise.all(
      updates.map(({ itemId, quantity }) =>
        prisma.inventory.upsert({
          where: { breakroomId_itemId: { breakroomId, itemId } },
          update: { quantity },
          create: { breakroomId, itemId, quantity },
        }),
      ),
    );

    return NextResponse.json({ updated: results.length });
  } catch (error) {
    console.error("Error updating inventory:", error);
    return NextResponse.json(
      { error: "Failed to update inventory" },
      { status: 500 },
    );
  }
}

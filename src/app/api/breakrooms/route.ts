import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const breakrooms = await prisma.breakroom.findMany({
      orderBy: { id: "asc" },
    });
    return NextResponse.json(breakrooms);
  } catch (error) {
    console.error("Error fetching breakrooms:", error);
    return NextResponse.json(
      { error: "Failed to fetch breakrooms" },
      { status: 500 },
    );
  }
}

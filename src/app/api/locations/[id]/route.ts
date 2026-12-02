import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  HttpError,
  isUniqueViolation,
  parseId,
  parseName,
  withOrg,
} from "@/lib/org";

type Ctx = { params: Promise<{ id: string }> };

async function findLocation(orgId: string, ctx: Ctx) {
  const id = parseId((await ctx.params).id);
  const location = await prisma.location.findFirst({ where: { id, orgId } });
  if (!location) throw new HttpError(404, "Location not found");
  return location;
}

export function PATCH(req: NextRequest, ctx: Ctx) {
  return withOrg(async (orgId) => {
    const location = await findLocation(orgId, ctx);
    const name = parseName((await req.json()).name);
    try {
      await prisma.location.update({ where: { id: location.id }, data: { name } });
    } catch (e) {
      if (isUniqueViolation(e))
        throw new HttpError(409, "A location with that name already exists");
      throw e;
    }
    return NextResponse.json({ id: location.id });
  });
}

export function DELETE(_req: NextRequest, ctx: Ctx) {
  return withOrg(async (orgId) => {
    const location = await findLocation(orgId, ctx);
    await prisma.location.delete({ where: { id: location.id } });
    return NextResponse.json({ deleted: location.id });
  });
}

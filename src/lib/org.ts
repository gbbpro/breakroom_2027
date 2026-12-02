import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

// Starter data every new organization gets. All of it can be edited or deleted.
const STARTER_LOCATION = "Breakroom 1";
const STARTER_ITEMS = [
  { name: "Dark Roast", category: "Coffee", price: 12.99, par: 4 },
  { name: "Decaf", category: "Coffee", price: 11.99, par: 2 },
  { name: "12oz Cups (sleeve)", category: "Supplies", price: 6.49, par: 6 },
  { name: "Sugar Packets", category: "Sweeteners", price: 8.49, par: 2 },
  { name: "Green Tea", category: "Tea", price: 5.99, par: 2 },
  { name: "Vanilla Creamer", category: "Creamer", price: 9.99, par: 3 },
];

const knownOrgs = new Set<string>();

/** Creates the organization row and its starter data the first time an org is seen. */
export async function ensureOrg(orgId: string) {
  if (knownOrgs.has(orgId)) return;
  const existing = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!existing) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.organization.create({ data: { id: orgId } });
        const location = await tx.location.create({
          data: { orgId, name: STARTER_LOCATION },
        });
        for (const { par, ...item } of STARTER_ITEMS) {
          await tx.item.create({
            data: {
              ...item,
              orgId,
              inventory: { create: { locationId: location.id, quantity: 0, par } },
            },
          });
        }
      });
    } catch (e) {
      // Another request seeded this org at the same moment; that's fine.
      if (!isUniqueViolation(e)) throw e;
    }
  }
  knownOrgs.add(orgId);
}

/** A readable name for the signed-in user, stored on activity log entries. */
export async function currentUserName() {
  const user = await currentUser();
  if (!user) return "Unknown user";
  return (
    user.fullName?.trim() ||
    user.username ||
    user.primaryEmailAddress?.emailAddress ||
    user.id
  );
}

export function isUniqueViolation(e: unknown) {
  return (
    e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002"
  );
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Runs a route handler for the signed-in user's active organization.
 * Every query in the handler must be scoped to the orgId it receives.
 */
export async function withOrg(
  handler: (orgId: string, userId: string) => Promise<Response>,
): Promise<Response> {
  const { userId, orgId } = await auth();
  if (!userId) return jsonError("Not signed in", 401);
  if (!orgId) return jsonError("No organization selected", 403);
  try {
    await ensureOrg(orgId);
    return await handler(orgId, userId);
  } catch (e) {
    if (e instanceof HttpError) return jsonError(e.message, e.status);
    console.error(e);
    return jsonError("Something went wrong", 500);
  }
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// ---- input parsing -------------------------------------------------------

export function parseName(value: unknown, field = "Name") {
  if (typeof value !== "string" || !value.trim())
    throw new HttpError(400, `${field} is required`);
  const name = value.trim();
  if (name.length > 80) throw new HttpError(400, `${field} is too long`);
  return name;
}

export function parseAmount(value: unknown, field: string) {
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 1_000_000)
    throw new HttpError(400, `${field} must be a number of 0 or more`);
  return n;
}

export function parseId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Not found");
  return id;
}

/** Parses [{ locationId, par }] — which locations stock an item and their par levels. */
export function parseLocationPars(value: unknown) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new HttpError(400, "locations must be a list");
  const byId = new Map<number, number>();
  for (const entry of value) {
    if (!Number.isInteger(entry?.locationId))
      throw new HttpError(400, "Each location needs a locationId");
    byId.set(entry.locationId, parseAmount(entry.par ?? 0, "Par"));
  }
  return [...byId].map(([locationId, par]) => ({ locationId, par }));
}

export function parseWholeNumber(value: unknown, field: string) {
  const n = parseAmount(value, field);
  if (!Number.isInteger(n) || n < 1)
    throw new HttpError(400, `${field} must be a whole number of 1 or more`);
  return n;
}

/** Keeps only the ids of locations that belong to this org. */
export async function ownedLocationIds(orgId: string, ids: number[]) {
  if (!ids.length) return [];
  const rows = await prisma.location.findMany({
    where: { orgId, id: { in: ids } },
    select: { id: true },
  });
  return rows.map((r) => r.id);
}

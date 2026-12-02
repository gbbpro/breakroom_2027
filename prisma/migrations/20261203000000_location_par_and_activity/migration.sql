-- Par levels move from the item to each location that stocks it.
ALTER TABLE "Inventory" ADD COLUMN "par" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Split each item's existing par evenly across its locations, rounded up to whole units.
UPDATE "Inventory" AS inv
SET "par" = CEIL(i."par" / counts.n)
FROM "Item" AS i,
     (SELECT "itemId", COUNT(*) AS n FROM "Inventory" GROUP BY "itemId") AS counts
WHERE inv."itemId" = i."id" AND counts."itemId" = i."id" AND i."par" > 0;

ALTER TABLE "Item" DROP COLUMN "par";

-- CreateTable
CREATE TABLE "Activity" (
    "id" SERIAL NOT NULL,
    "orgId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userName" TEXT NOT NULL,
    "locationId" INTEGER,
    "locationName" TEXT,
    "toLocationId" INTEGER,
    "toLocationName" TEXT,
    "itemId" INTEGER,
    "itemName" TEXT,
    "quantity" DOUBLE PRECISION,
    "changes" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Activity_orgId_createdAt_idx" ON "Activity"("orgId", "createdAt");

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

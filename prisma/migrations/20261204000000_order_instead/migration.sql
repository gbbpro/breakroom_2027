-- A location can be marked to get an item by ordering rather than by moving stock.
ALTER TABLE "Inventory" ADD COLUMN "orderInstead" BOOLEAN NOT NULL DEFAULT false;

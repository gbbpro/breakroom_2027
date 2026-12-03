export type LocationSummary = {
  id: number;
  name: string;
  itemCount: number;
  value: number;
  lastCounted: string | null;
};

export type ItemSummary = {
  id: number;
  name: string;
  category: string;
  price: number;
  /** Sum of the par levels at every location that stocks this item. */
  par: number;
  total: number;
  value: number;
  /** Whole units to order after suggested moves are made. */
  order: number;
  orderCost: number;
  /** True when at least one location is below its par. */
  belowPar: boolean;
  locationIds: number[];
  byLocation: { locationId: number; quantity: number; par: number }[];
  moves: { fromLocationId: number; toLocationId: number; quantity: number }[];
  /** Locations still short that are set to order instead of receiving moves. */
  orderInstead: number[];
};

export type ActivityEntry = {
  id: number;
  type: "count" | "move" | "skip";
  userName: string;
  locationName: string | null;
  toLocationName: string | null;
  itemName: string | null;
  quantity: number | null;
  changes: { itemName: string; before: number; after: number }[] | null;
  createdAt: string;
};

export type LocationInventory = {
  id: number;
  name: string;
  countedAt: string | null;
  inventory: {
    itemId: number;
    quantity: number;
    par: number;
    item: { id: number; name: string; category: string; price: number };
  }[];
};

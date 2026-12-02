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
  par: number;
  total: number;
  value: number;
  order: number;
  orderCost: number;
  belowPar: boolean;
  locationIds: number[];
  byLocation: { locationId: number; quantity: number }[];
};

export type LocationInventory = {
  id: number;
  name: string;
  countedAt: string | null;
  inventory: {
    itemId: number;
    quantity: number;
    item: { id: number; name: string; category: string; price: number };
  }[];
};

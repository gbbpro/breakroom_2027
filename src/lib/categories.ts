export const DEFAULT_CATEGORIES = [
  "Coffee",
  "Supplies",
  "Sweeteners",
  "Tea",
  "Creamer",
];

const ICONS: Record<string, string> = {
  coffee: "☕",
  supplies: "🍽️",
  sweeteners: "🍬",
  tea: "🫖",
  creamer: "🥛",
  snacks: "🍪",
  drinks: "🥤",
  cleaning: "🧽",
};

export function categoryIcon(category: string) {
  return ICONS[category.trim().toLowerCase()] ?? "📦";
}

export const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatQty(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "");
}

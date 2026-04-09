export const BREAKROOMS = [
  'Breakroom 1',
  'Breakroom 2',
  'Breakroom 3',
  'Breakroom 4',
  'Breakroom 5',
  'Breakroom 6',
  'Breakroom 7',
]

export type Category = 'Coffee' | 'Supplies' | 'Sweeteners' | 'Tea' | 'Creamer'

export interface Item {
  name: string
  category: Category
}

export const ITEMS: Item[] = [
  // Coffee
  { name: 'Dark Roast', category: 'Coffee' },
  { name: 'Medium Roast', category: 'Coffee' },
  { name: 'Decaf', category: 'Coffee' },
  // Supplies
  { name: '12oz Cup', category: 'Supplies' },
  { name: 'Dome Lid', category: 'Supplies' },
  { name: '9" Plate', category: 'Supplies' },
  { name: '6" Plate', category: 'Supplies' },
  { name: 'Fork', category: 'Supplies' },
  { name: 'Knife', category: 'Supplies' },
  { name: 'Spoon', category: 'Supplies' },
  // Sweeteners
  { name: 'Canister Sugar', category: 'Sweeteners' },
  { name: 'Sugar', category: 'Sweeteners' },
  { name: 'Splenda', category: 'Sweeteners' },
  { name: 'Raw Sugar', category: 'Sweeteners' },
  { name: 'Equal', category: 'Sweeteners' },
  { name: 'Stevia', category: 'Sweeteners' },
  // Tea
  { name: 'Breakfast Tea', category: 'Tea' },
  { name: 'Irish Breakfast', category: 'Tea' },
  { name: 'Chamomile', category: 'Tea' },
  { name: 'Orange Pekoe', category: 'Tea' },
  { name: 'Cinnamon Orange', category: 'Tea' },
  { name: 'Lemon Ginger', category: 'Tea' },
  { name: 'Green Tea', category: 'Tea' },
  // Creamer
  { name: 'Powdered Creamer', category: 'Creamer' },
  { name: 'Vanilla Creamer', category: 'Creamer' },
  { name: 'Hazelnut Creamer', category: 'Creamer' },
  { name: 'Original Creamer', category: 'Creamer' },
]

export const CATEGORIES: Category[] = ['Coffee', 'Supplies', 'Sweeteners', 'Tea', 'Creamer']

export const CATEGORY_ICONS: Record<Category, string> = {
  Coffee: '☕',
  Supplies: '🍽️',
  Sweeteners: '🍬',
  Tea: '🫖',
  Creamer: '🥛',
}

export const CATEGORY_COLORS: Record<Category, string> = {
  Coffee: 'amber',
  Supplies: 'slate',
  Sweeteners: 'pink',
  Tea: 'emerald',
  Creamer: 'sky',
}

import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaNeon } from '@prisma/adapter-neon'

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const BREAKROOMS = [
  'Breakroom 1', 'Breakroom 2', 'Breakroom 3', 'Breakroom 4',
  'Breakroom 5', 'Breakroom 6', 'Breakroom 7',
]

const ITEMS = [
  { name: 'Dark Roast', category: 'Coffee' },
  { name: 'Medium Roast', category: 'Coffee' },
  { name: 'Decaf', category: 'Coffee' },
  { name: '12oz Cup', category: 'Supplies' },
  { name: 'Dome Lid', category: 'Supplies' },
  { name: '9" Plate', category: 'Supplies' },
  { name: '6" Plate', category: 'Supplies' },
  { name: 'Fork', category: 'Supplies' },
  { name: 'Knife', category: 'Supplies' },
  { name: 'Spoon', category: 'Supplies' },
  { name: 'Canister Sugar', category: 'Sweeteners' },
  { name: 'Sugar', category: 'Sweeteners' },
  { name: 'Splenda', category: 'Sweeteners' },
  { name: 'Raw Sugar', category: 'Sweeteners' },
  { name: 'Equal', category: 'Sweeteners' },
  { name: 'Stevia', category: 'Sweeteners' },
  { name: 'Breakfast Tea', category: 'Tea' },
  { name: 'Irish Breakfast', category: 'Tea' },
  { name: 'Chamomile', category: 'Tea' },
  { name: 'Orange Pekoe', category: 'Tea' },
  { name: 'Cinnamon Orange', category: 'Tea' },
  { name: 'Lemon Ginger', category: 'Tea' },
  { name: 'Green Tea', category: 'Tea' },
  { name: 'Powdered Creamer', category: 'Creamer' },
  { name: 'Vanilla Creamer', category: 'Creamer' },
  { name: 'Hazelnut Creamer', category: 'Creamer' },
  { name: 'Original Creamer', category: 'Creamer' },
]

async function main() {
  console.log('🌱 Seeding database...')

  // Reset all inventory quantities to 0
  await prisma.inventory.updateMany({ data: { quantity: 0 } })
  console.log('✅ Reset all inventory quantities to 0')

  for (const name of BREAKROOMS) {
    await prisma.breakroom.upsert({
      where: { name },
      update: {},
      create: { name },
    })
  }
  console.log('✅ Created/verified 7 breakrooms')

  for (let i = 0; i < ITEMS.length; i++) {
    const item = ITEMS[i]
    await prisma.inventoryItem.upsert({
      where: { id: i + 1 },
      update: { name: item.name, category: item.category },
      create: { name: item.name, category: item.category },
    })
  }
  console.log('✅ Created/verified ' + ITEMS.length + ' inventory items')

  const breakrooms = await prisma.breakroom.findMany()
  const items = await prisma.inventoryItem.findMany()

  for (const breakroom of breakrooms) {
    for (const item of items) {
      await prisma.inventory.upsert({
        where: { breakroomId_itemId: { breakroomId: breakroom.id, itemId: item.id } },
        update: {},
        create: { breakroomId: breakroom.id, itemId: item.id, quantity: 0 },
      })
    }
  }
  console.log('✅ Created/verified ' + (breakrooms.length * items.length) + ' inventory records')
  console.log('🎉 Seed complete!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())

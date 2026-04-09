import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const items = await prisma.inventoryItem.findMany({
      include: {
        inventory: {
          include: {
            breakroom: true,
          },
        },
      },
      orderBy: { category: 'asc' },
    })

    const totals = items.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      total: item.inventory.reduce((sum, inv) => sum + inv.quantity, 0),
      byBreakroom: item.inventory.map((inv) => ({
        breakroomId: inv.breakroomId,
        breakroomName: inv.breakroom.name,
        quantity: inv.quantity,
      })),
    }))

    return NextResponse.json(totals)
  } catch (error) {
    console.error('Error fetching totals:', error)
    return NextResponse.json({ error: 'Failed to fetch inventory totals' }, { status: 500 })
  }
}

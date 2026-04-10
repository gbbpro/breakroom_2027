import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const breakrooms = await prisma.breakroom.findMany({ orderBy: { id: 'asc' } })
    
    const items = await prisma.inventoryItem.findMany({
      include: {
        inventory: {
          include: { breakroom: true },
        },
      },
      orderBy: { category: 'asc' },
    })

    const totals = items.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      total: item.inventory.reduce((sum, inv) => sum + inv.quantity, 0),
      byBreakroom: breakrooms.map((br) => {
        const inv = item.inventory.find(i => i.breakroomId === br.id)
        return {
          breakroomId: br.id,
          breakroomName: br.name,
          quantity: inv?.quantity ?? 0,
        }
      }),
    }))

    return NextResponse.json(totals)
  } catch (error) {
    console.error('Error fetching totals:', error)
    return NextResponse.json({ error: 'Failed to fetch inventory totals' }, { status: 500 })
  }
}

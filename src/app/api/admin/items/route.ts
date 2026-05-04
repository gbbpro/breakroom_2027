import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const items = await prisma.inventoryItem.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    })
    return NextResponse.json(items)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, category, breakroomIds } = await req.json()
    if (!name?.trim() || !category?.trim()) {
      return NextResponse.json({ error: 'Name and category required' }, { status: 400 })
    }
    const item = await prisma.inventoryItem.create({
      data: { name: name.trim(), category: category.trim(), par: 0 },
    })
    if (breakroomIds?.length) {
      await prisma.inventory.createMany({
        data: breakroomIds.map((brId: number) => ({
          breakroomId: brId, itemId: item.id, quantity: 0,
        })),
      })
    }
    return NextResponse.json(item)
  } catch (error) {
    console.error('Error adding item:', error)
    return NextResponse.json({ error: 'Failed to add item' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { id, par } = await req.json()
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    const updated = await prisma.inventoryItem.update({
      where: { id },
      data: { par: parseFloat(par) || 0 },
    })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating par:', error)
    return NextResponse.json({ error: 'Failed to update par' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { id } = await req.json()
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
    await prisma.inventory.deleteMany({ where: { itemId: id } })
    await prisma.inventoryItem.delete({ where: { id } })
    return NextResponse.json({ deleted: id })
  } catch (error) {
    console.error('Error deleting item:', error)
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 })
  }
}

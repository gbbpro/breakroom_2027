import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(req: NextRequest) {
  try {
    const { id, name } = await req.json()
    if (!id || !name?.trim()) {
      return NextResponse.json({ error: 'ID and name required' }, { status: 400 })
    }
    const updated = await prisma.breakroom.update({
      where: { id },
      data: { name: name.trim() },
    })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating breakroom:', error)
    return NextResponse.json({ error: 'Failed to update breakroom' }, { status: 500 })
  }
}

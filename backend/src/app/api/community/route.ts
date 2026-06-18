export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const images = await prisma.creation.findMany({
    where: { isPublic: true, type: 'image' },
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true } }, communityLikes: true },
  })
  return NextResponse.json({ images })
}
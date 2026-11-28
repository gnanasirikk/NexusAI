export const dynamic = 'force-dynamic'

import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  // Public route: works signed out, but if signed in we also mark the images this user liked
  const { userId } = await auth()
  const me = userId ? await prisma.user.findUnique({ where: { clerkId: userId }, select: { id: true } }) : null

  const images = await prisma.creation.findMany({
    where: { isPublic: true, type: 'image' },
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true } }, communityLikes: true },
  })
  return NextResponse.json({
    images: images.map(img => ({ ...img, likedByMe: !!me && img.communityLikes.some(l => l.userId === me.id) })),
  })
}
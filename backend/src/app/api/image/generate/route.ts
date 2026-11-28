export const dynamic = 'force-dynamic'

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit, refundCredit } from '@/lib/credits'
import { v2 as cloudinary } from 'cloudinary'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { prompt, style = 'Realistic', isPublic = false } = await req.json()
  if (!prompt) return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  })

  try {
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(`${prompt}, ${style} style`)}?width=512&height=512&nologo=true&seed=${Math.floor(Math.random() * 2147483647)}`
    const response = await fetch(imageUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (NexusAI)' } })
    const contentType = response.headers.get('content-type') || ''
    if (!response.ok || !contentType.startsWith('image')) {
      const detail = (await response.text()).slice(0, 200)
      console.error('Pollinations error:', response.status, detail)
      await refundCredit(userId)
      if (response.status === 402 || response.status === 429) {
        return NextResponse.json({ error: 'Image service is busy (free limit: 1 image per 45 seconds). Please try again in a minute.' }, { status: 429 })
      }
      return NextResponse.json({ error: `Image generation failed (Pollinations ${response.status}: ${detail})` }, { status: 502 })
    }
    const imageBuffer = await response.arrayBuffer()
    const base64Image = Buffer.from(imageBuffer).toString('base64')

    const uploaded = await cloudinary.uploader.upload(
      `data:image/jpeg;base64,${base64Image}`,
      { folder: 'nexusai/generated' }
    )

    const user = await prisma.user.findUnique({ where: { clerkId: userId } })
    const creation = await prisma.creation.create({
      data: { userId: user!.id, type: 'image', prompt, style, resultUrl: uploaded.secure_url, isPublic },
    })

    return NextResponse.json({ imageUrl: uploaded.secure_url, creationId: creation.id })
  } catch (error) {
    console.error('Image generation error:', error)
    await refundCredit(userId)
    return NextResponse.json({ error: `Image generation failed (${(error as any)?.message || 'unknown error'})` }, { status: 500 })
  }
}
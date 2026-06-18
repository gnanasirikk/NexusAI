export const dynamic = 'force-dynamic'
import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit } from '@/lib/credits'
import { v2 as cloudinary } from 'cloudinary'


cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function POST(req: NextRequest) {

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('image') as File
  const objectToRemove = formData.get('object') as string

  if (!file || !objectToRemove) {
    return NextResponse.json({ error: 'Image and object description are required' }, { status: 400 })
  }

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  try {
    // Upload original image to Cloudinary first
    const buffer = Buffer.from(await file.arrayBuffer())
    const base64 = buffer.toString('base64')

    const uploaded = await cloudinary.uploader.upload(
      `data:${file.type};base64,${base64}`,
      { folder: 'nexusai/object-removed' }
    )

    // Use Cloudinary AI to remove object
    const resultUrl = cloudinary.url(uploaded.public_id, {
      effect: `gen_remove:prompt_${objectToRemove}`,
      format: 'png',
    })

    const user = await prisma.user.findUnique({ where: { clerkId: userId } })
    await prisma.creation.create({
      data: {
        userId: user!.id,
        type: 'remove-object',
        prompt: `Remove: ${objectToRemove}`,
        resultUrl,
      },
    })

    return NextResponse.json({ imageUrl: resultUrl })
  } catch (error) {
    console.error('Remove object error:', error)
    return NextResponse.json({ error: 'Object removal failed' }, { status: 500 })
  }
}
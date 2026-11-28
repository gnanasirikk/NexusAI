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

  const formData = await req.formData()
  const file = formData.get('image') as File
  const objectToRemove = formData.get('object') as string

  if (!file || !objectToRemove) {
    return NextResponse.json({ error: 'Image and object description are required' }, { status: 400 })
  }

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  })

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const base64 = buffer.toString('base64')

    const uploaded = await cloudinary.uploader.upload(
      `data:${file.type};base64,${base64}`,
      { folder: 'nexusai/object-removed' }
    )

    const resultUrl = cloudinary.url(uploaded.public_id, {
      effect: `gen_remove:prompt_${objectToRemove}`,
      format: 'png',
    })

    // Cloudinary generates this image on first request and answers 423 until it's ready
    let ready = false
    for (let i = 0; i < 20 && !ready; i++) {
      const check = await fetch(resultUrl)
      if (check.ok) ready = true
      else if (check.status === 423) await new Promise(r => setTimeout(r, 2500))
      else {
        console.error('Cloudinary gen_remove error:', check.status, check.headers.get('x-cld-error'))
        break
      }
    }
    if (!ready) {
      await refundCredit(userId)
      return NextResponse.json({ error: 'Object removal is taking too long or failed. Please try again.' }, { status: 504 })
    }

    const user = await prisma.user.findUnique({ where: { clerkId: userId } })
    await prisma.creation.create({
      data: { userId: user!.id, type: 'remove-object', prompt: `Remove: ${objectToRemove}`, resultUrl },
    })

    return NextResponse.json({ imageUrl: resultUrl })
  } catch (error) {
    console.error('Remove object error:', error)
    await refundCredit(userId)
    return NextResponse.json({ error: 'Object removal failed' }, { status: 500 })
  }
}
export const dynamic = 'force-dynamic'

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit, refundCredit } from '@/lib/credits'
import { v2 as cloudinary } from 'cloudinary'

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('image') as File
  if (!file) return NextResponse.json({ error: 'Image is required' }, { status: 400 })

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  })

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const rbFormData = new FormData()
    rbFormData.append('image_file', new Blob([buffer], { type: file.type }), file.name)
    rbFormData.append('size', 'auto')

    const rbResponse = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: { 'X-Api-Key': process.env.REMOVEBG_API_KEY! },
      body: rbFormData,
    })

    if (!rbResponse.ok) {
      const err = await rbResponse.json()
      console.error('remove.bg error:', err)
      await refundCredit(userId)
      return NextResponse.json({ error: `Background removal failed (remove.bg ${rbResponse.status}: ${err?.errors?.[0]?.title || 'error'})` }, { status: 502 })
    }

    const resultBuffer = await rbResponse.arrayBuffer()
    const resultBase64 = Buffer.from(resultBuffer).toString('base64')

    const uploaded = await cloudinary.uploader.upload(
      `data:image/png;base64,${resultBase64}`,
      { folder: 'nexusai/bg-removed' }
    )

    const user = await prisma.user.findUnique({ where: { clerkId: userId } })
    await prisma.creation.create({
      data: { userId: user!.id, type: 'remove-bg', prompt: 'Background removal', resultUrl: uploaded.secure_url },
    })

    return NextResponse.json({ imageUrl: uploaded.secure_url })
  } catch (error) {
    console.error('Remove BG error:', error)
    await refundCredit(userId)
    return NextResponse.json({ error: 'Background removal failed' }, { status: 500 })
  }
}
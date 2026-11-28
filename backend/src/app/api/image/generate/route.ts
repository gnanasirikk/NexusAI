export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit, refundCredit } from '@/lib/credits'
import { v2 as cloudinary } from 'cloudinary'

// Primary: Cloudflare Workers AI (FLUX.1 schnell) — reliable, uses our own account quota.
async function generateWithCloudflare(fullPrompt: string): Promise<string> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const token = process.env.CLOUDFLARE_API_TOKEN
  if (!accountId || !token) throw new Error('Cloudflare keys are not set')

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: fullPrompt, steps: 6, seed: Math.floor(Math.random() * 2147483647) }),
    }
  )
  const data = await res.json().catch(() => null)
  const image = data?.result?.image
  if (!res.ok || !image) {
    const msg = data?.errors?.[0]?.message || `HTTP ${res.status}`
    throw new Error(`Cloudflare: ${msg}`)
  }
  return `data:image/jpeg;base64,${image}`
}

// Backup: Pollinations free API (rate-limited, often busy)
async function generateWithPollinations(fullPrompt: string): Promise<string> {
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=512&height=512&nologo=true&seed=${Math.floor(Math.random() * 2147483647)}`
  const res = await fetch(url)
  const type = res.headers.get('content-type') || ''
  if (!res.ok || !type.startsWith('image')) throw new Error(`Pollinations: HTTP ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  return `data:${type};base64,${buf.toString('base64')}`
}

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

  const fullPrompt = `${prompt}, ${style}`
  let dataUri: string
  try {
    dataUri = await generateWithCloudflare(fullPrompt)
  } catch (cfError: any) {
    console.error('Cloudflare failed, trying Pollinations:', cfError?.message)
    try {
      dataUri = await generateWithPollinations(fullPrompt)
    } catch (pError: any) {
      console.error('Pollinations failed:', pError?.message)
      await refundCredit(userId)
      return NextResponse.json(
        { error: `Image generation failed (${cfError?.message}; ${pError?.message}). Your credit was refunded.` },
        { status: 502 }
      )
    }
  }

  try {
    const uploaded = await cloudinary.uploader.upload(dataUri, { folder: 'nexusai/generated' })
    const user = await prisma.user.findUnique({ where: { clerkId: userId } })
    const creation = await prisma.creation.create({
      data: { userId: user!.id, type: 'image', prompt, style, resultUrl: uploaded.secure_url, isPublic },
    })
    return NextResponse.json({ imageUrl: uploaded.secure_url, creationId: creation.id })
  } catch (error: any) {
    console.error('Image upload error:', error)
    await refundCredit(userId)
    return NextResponse.json({ error: `Image generation failed (${error?.message || 'upload error'})` }, { status: 500 })
  }
}

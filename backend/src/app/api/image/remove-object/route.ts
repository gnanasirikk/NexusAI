export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit, refundCredit } from '@/lib/credits'
import { v2 as cloudinary } from 'cloudinary'
import Groq from 'groq-sdk'

// Cloudinary's AI understands plain object names best ("eyeglasses"), not slang ("specs").
// Ask Groq to turn the user's words into a short, literal object name.
async function toObjectName(userText: string): Promise<string> {
  const fallback = userText.replace(/[;:/\\,()]/g, ' ').replace(/\s+/g, ' ').trim()
  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [
        {
          role: 'system',
          content:
            'Convert what the user wants removed from a photo into a short, literal English object name (1-4 words) that an image segmentation model will recognise. Expand slang and abbreviations (e.g. "specs" -> "eyeglasses", "shades" -> "sunglasses", "ppl" -> "people", "bike" -> "bicycle"). Keep colour or position words if given. Reply with the object name only, no punctuation.',
        },
        { role: 'user', content: userText },
      ],
      max_tokens: 500,
    })
    const name = (completion.choices[0]?.message?.content || '').replace(/[;:/\\,()."']/g, ' ').replace(/\s+/g, ' ').trim()
    return name && name.length <= 60 ? name : fallback
  } catch (e: any) {
    console.error('Object name rewrite failed, using raw text:', e?.message)
    return fallback
  }
}

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('image') as File
  const objectToRemove = (formData.get('object') as string || '').trim()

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
    const uploaded = await cloudinary.uploader.upload(
      `data:${file.type || 'image/jpeg'};base64,${buffer.toString('base64')}`,
      { folder: 'nexusai/object-removed' }
    )

    const objectName = await toObjectName(objectToRemove)

    // multiple_true removes every copy (e.g. several people). No remove-shadow: it repaints too much
    // of the photo (on faces it changed the whole person), so we keep the edit tight to the object.
    const resultUrl = cloudinary.url(uploaded.public_id, {
      effect: `gen_remove:prompt_${objectName};multiple_true`,
      format: 'png',
      secure: true,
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
      return NextResponse.json({ error: 'Object removal failed or took too long. Your credit was refunded — please try again.' }, { status: 504 })
    }

    const user = await prisma.user.findUnique({ where: { clerkId: userId } })
    await prisma.creation.create({
      data: { userId: user!.id, type: 'remove-object', prompt: `Remove: ${objectToRemove}`, resultUrl },
    })

    return NextResponse.json({ imageUrl: resultUrl, detectedAs: objectName })
  } catch (error) {
    console.error('Remove object error:', error)
    await refundCredit(userId)
    return NextResponse.json({ error: 'Object removal failed' }, { status: 500 })
  }
}

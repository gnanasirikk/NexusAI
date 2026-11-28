export const dynamic = 'force-dynamic'

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit, refundCredit } from '@/lib/credits'

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { topic } = await req.json()
  if (!topic) return NextResponse.json({ error: 'Topic is required' }, { status: 400 })

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'mistral-small-latest',
      messages: [
        { role: 'system', content: 'You are a creative blog title generator. Return exactly 10 catchy, SEO-friendly blog titles as a JSON array of strings. Return only the JSON array, nothing else.' },
        { role: 'user', content: `Generate 10 blog titles for the topic: ${topic}` },
      ],
    }),
  })

  const data = await response.json()
  if (!response.ok) {
    console.error('Mistral error:', response.status, data)
    await refundCredit(userId)
    const reason = data?.message || data?.detail || data?.error || `HTTP ${response.status}`
    return NextResponse.json({ error: `Title generation failed (Mistral ${response.status}: ${typeof reason === 'string' ? reason : JSON.stringify(reason)})` }, { status: 502 })
  }
  const content = data.choices?.[0]?.message?.content || '[]'

  let titles = []
  try {
    const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    titles = JSON.parse(cleaned)
  } catch {
    titles = content
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .split('\n')
      .filter((line: string) => line.trim() && line.trim() !== '[' && line.trim() !== ']')
      .map((line: string) => line.replace(/^["'\d.\-\s]+/, '').replace(/[",]$/g, '').trim())
      .filter(Boolean)
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } })
  await prisma.creation.create({
    data: { userId: user!.id, type: 'blog-titles', prompt: topic, resultText: JSON.stringify(titles) },
  })

  return NextResponse.json({ titles })
}
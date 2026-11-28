export const dynamic = 'force-dynamic'

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit, refundCredit } from '@/lib/credits'
import Groq from 'groq-sdk'

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { topic } = await req.json()
  if (!topic) return NextResponse.json({ error: 'Topic is required' }, { status: 400 })

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  // Mistral's API now requires a paid subscription (402), so titles use Groq like Write Article
  let content = '[]'
  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [
        { role: 'system', content: 'You are a creative blog title generator. Return exactly 10 catchy, SEO-friendly blog titles as a JSON array of strings. Return only the JSON array, nothing else.' },
        { role: 'user', content: `Generate 10 blog titles for the topic: ${topic}` },
      ],
      max_tokens: 3000,
    })
    content = completion.choices[0]?.message?.content || '[]'
  } catch (error: any) {
    console.error('Blog titles error:', error?.status, error?.message)
    await refundCredit(userId)
    return NextResponse.json({ error: `Title generation failed (${error?.status || ''} ${error?.message || ''})`.trim() }, { status: 502 })
  }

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
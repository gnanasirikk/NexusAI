export const dynamic = 'force-dynamic'

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit, refundCredit } from '@/lib/credits'
import Groq from 'groq-sdk'

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { topic, length = 'medium' } = await req.json()
  if (!topic) return NextResponse.json({ error: 'Topic is required' }, { status: 400 })

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
  const wordCount = length === 'short' ? '300-500' : length === 'long' ? '1000-1500' : '500-800'

  try {
    // llama-3.3-70b-versatile was shut down by Groq on 16 Aug 2026; gpt-oss-120b is the recommended replacement
    const completion = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [
        { role: 'system', content: 'You are an expert content writer. Write well-structured, engaging articles with proper headings and paragraphs. Return clean text only.' },
        { role: 'user', content: `Write a ${wordCount} word article about: ${topic}` },
      ],
      max_tokens: 6000,
    })

    const article = completion.choices[0]?.message?.content || ''
    if (!article) return NextResponse.json({ error: 'Article generation returned empty text' }, { status: 502 })

    const user = await prisma.user.findUnique({ where: { clerkId: userId } })
    await prisma.creation.create({
      data: { userId: user!.id, type: 'article', prompt: topic, resultText: article },
    })

    return NextResponse.json({ article })
  } catch (error: any) {
    console.error('Article generation error:', error?.status, error?.message)
    await refundCredit(userId)
    return NextResponse.json({ error: `Article generation failed (${error?.status || ''} ${error?.message || ''})`.trim() }, { status: 500 })
  }
}
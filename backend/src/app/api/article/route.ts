export const dynamic = 'force-dynamic'

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit } from '@/lib/credits'
import Groq from 'groq-sdk'

export async function POST(req: NextRequest) {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { topic, length = 'medium' } = await req.json()
  if (!topic) return NextResponse.json({ error: 'Topic is required' }, { status: 400 })

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  const wordCount = length === 'short' ? '300-500' : length === 'long' ? '1000-1500' : '500-800'

  const completion = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: 'You are an expert content writer. Write well-structured, engaging articles with proper headings and paragraphs. Return clean text only.' },
      { role: 'user', content: `Write a ${wordCount} word article about: ${topic}` },
    ],
    max_tokens: 2000,
  })

  const article = completion.choices[0]?.message?.content || ''

  const user = await prisma.user.findUnique({ where: { clerkId: userId } })
  await prisma.creation.create({
    data: { userId: user!.id, type: 'article', prompt: topic, resultText: article },
  })

  return NextResponse.json({ article })
}
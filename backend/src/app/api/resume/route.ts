export const dynamic = 'force-dynamic'

import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit, refundCredit } from '@/lib/credits'
import { extractText, getDocumentProxy } from 'unpdf'
import mammoth from 'mammoth'

export const maxDuration = 60

// Read the text out of an uploaded resume (PDF, DOCX or TXT)
async function readResumeFile(file: File): Promise<string> {
  const name = file.name.toLowerCase()
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const pdf = await getDocumentProxy(bytes)
    const { text } = await extractText(pdf, { mergePages: true })
    return text as string
  }
  if (name.endsWith('.docx')) {
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) })
    return value
  }
  if (name.endsWith('.txt') || file.type.startsWith('text/')) {
    return new TextDecoder().decode(bytes)
  }
  throw new Error('Unsupported file type. Please upload a PDF, DOCX or TXT file.')
}

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let resumeText = ''
  try {
    if ((req.headers.get('content-type') || '').includes('multipart/form-data')) {
      const form = await req.formData()
      const file = form.get('resume') as File | null
      if (!file) return NextResponse.json({ error: 'Please upload your resume file' }, { status: 400 })
      if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'File is too large (max 5 MB)' }, { status: 400 })
      resumeText = await readResumeFile(file)
    } else {
      resumeText = (await req.json()).resumeText || ''
    }
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Could not read the resume file' }, { status: 400 })
  }
  resumeText = resumeText.replace(/\s+\n/g, '\n').trim()
  if (resumeText.length < 50) {
    return NextResponse.json({ error: 'Could not find enough text in this file. If it is a scanned PDF (an image), please upload a text-based PDF or DOCX.' }, { status: 400 })
  }
  resumeText = resumeText.slice(0, 20000)

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  const response = await fetch('https://api.cohere.com/v2/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.COHERE_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'command-a-03-2025',
      messages: [
        {
          role: 'system',
          content: `You are an expert ATS resume reviewer. Analyze the resume and return ONLY this JSON:
{
  "atsScore": <0-100>,
  "overallFeedback": "<2-3 sentence summary>",
  "strengths": ["<s1>", "<s2>", "<s3>"],
  "improvements": ["<i1>", "<i2>", "<i3>"],
  "keywordSuggestions": ["<k1>", "<k2>", "<k3>"],
  "sectionScores": { "contact": <0-100>, "summary": <0-100>, "experience": <0-100>, "skills": <0-100>, "education": <0-100> }
}`,
        },
        { role: 'user', content: `Review this resume:\n\n${resumeText}` },
      ],
    }),
  })

  const data = await response.json()
  if (!response.ok) {
    console.error('Cohere error:', response.status, data)
    await refundCredit(userId)
    return NextResponse.json({ error: `Resume review failed (Cohere ${response.status}: ${data?.message || 'error'})` }, { status: 502 })
  }
  const content = data.message?.content?.[0]?.text || '{}'

  let review
  try {
    const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    review = JSON.parse(cleaned)
  } catch {
    review = { error: 'Could not parse review', raw: content }
  }

  const user = await prisma.user.findUnique({ where: { clerkId: userId } })
  await prisma.creation.create({
    data: { userId: user!.id, type: 'resume', prompt: 'Resume Review', resultText: JSON.stringify(review) },
  })

  return NextResponse.json({ review })
}
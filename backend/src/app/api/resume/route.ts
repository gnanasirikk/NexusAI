import { auth } from '@clerk/nextjs/server'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkAndDeductCredit } from '@/lib/credits'
export const dynamic = 'force-dynamic'


export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { resumeText } = await req.json()
  if (!resumeText) return NextResponse.json({ error: 'Resume text is required' }, { status: 400 })

  const credit = await checkAndDeductCredit(userId)
  if (!credit.success) return NextResponse.json({ error: credit.message }, { status: 402 })

  const response = await fetch('https://api.cohere.com/v2/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.COHERE_API_KEY}` },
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
//   console.log('Cohere response:', JSON.stringify(data, null, 2)) 
  const content = data.message?.content?.[0]?.text || '{}'
//   console.log('Content:', content)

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
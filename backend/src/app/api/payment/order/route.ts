import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import Razorpay from 'razorpay'
export const dynamic = 'force-dynamic'


const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
})

export async function POST() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const order = await razorpay.orders.create({
    amount: 49900,
    currency: 'INR',
    receipt: `receipt_${Date.now()}`,
  })

  return NextResponse.json({ orderId: order.id, amount: order.amount })
}
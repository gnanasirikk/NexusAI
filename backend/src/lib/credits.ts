import { prisma } from './prisma'

export async function checkAndDeductCredit(clerkId: string) {
  const user = await prisma.user.findUnique({ where: { clerkId } })
  if (!user) return { success: false, message: 'User not found' }
  if (user.credits <= 0) return { success: false, message: 'No credits remaining. Please upgrade your plan.' }
  await prisma.user.update({ where: { clerkId }, data: { credits: { decrement: 1 } } })
  return { success: true }
}
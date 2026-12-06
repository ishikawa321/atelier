import { HttpError, text } from './security.js'
import type { Prisma } from './generated/prisma/client.js'

export async function discountFor(db: Prisma.TransactionClient, code: unknown, subtotal: number) {
  if (!code) return { discount: 0, couponCode: null }
  const couponCode = text(code, 'Voucher', 1, 40).toUpperCase()
  const coupon = await db.coupon.findUnique({ where: { code: couponCode } })
  if (!coupon || !coupon.isActive || coupon.expiresAt <= new Date() || subtotal < coupon.minimum) throw new HttpError(400, 'Voucher is invalid, expired, or the minimum spend has not been reached.')
  const amount = coupon.kind === 'percent' ? Math.floor(subtotal * coupon.value / 100) : coupon.value
  return { discount: Math.min(subtotal - 1, amount), couponCode }
}

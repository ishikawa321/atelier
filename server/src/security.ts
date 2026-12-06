import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type { Request, Response, NextFunction } from 'express'
import { prisma } from './lib/prisma.js'

const scrypt = promisify(scryptCallback)
export const hash = (value: string) => createHash('sha256').update(value).digest('hex')
export const token = () => randomBytes(32).toString('hex')
export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}
export function text(value: unknown, label: string, min = 1, max = 200): string {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) throw new HttpError(400, `${label} must contain ${min}?${max} characters.`)
  return value.trim()
}
export function email(value: unknown) {
  const result = text(value, 'Email', 3, 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) throw new HttpError(400, 'Enter a valid email address.')
  return result
}
export function integer(value: unknown, label: string, min = 0, max = 100000000) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new HttpError(400, `${label} must be a whole number between ${min} and ${max}.`)
  return value
}
export async function passwordHash(value: unknown) {
  const password = text(value, 'Password', 12, 128)
  const salt = token()
  const key = await scrypt(password, salt, 64) as Buffer
  return `${salt}:${key.toString('hex')}`
}
export async function passwordMatches(value: unknown, stored: string) {
  if (typeof value !== 'string' || value.length > 128) return false
  const [salt, expected] = stored.split(':')
  const key = await scrypt(value.trim(), salt!, 64) as Buffer
  const reference = Buffer.from(expected!, 'hex')
  return reference.length === key.length && timingSafeEqual(reference, key)
}
export function sessionToken(req: Request) {
  return (req.headers.cookie ?? '').split(';').map((part) => part.trim()).find((part) => part.startsWith('atelier_session='))?.slice(16) ?? ''
}
export async function customer(req: Request) {
  const session = await prisma.session.findUnique({ where: { tokenHash: hash(sessionToken(req)) }, include: { customer: true } })
  if (!session || session.expiresAt < new Date()) throw new HttpError(401, 'Please log in to continue.')
  return session.customer
}
export async function admin(req: Request) {
  const user = await customer(req)
  if (user.role !== 'admin') throw new HttpError(403, 'Administrator access is required.')
  return user
}
export async function newSession(req: Request, res: Response, customerId: string, authProvider = 'password') {
  await prisma.session.deleteMany({ where: { tokenHash: hash(sessionToken(req)) } })
  const secret = token()
  await prisma.session.create({ data: { tokenHash: hash(secret), customerId, authProvider, expiresAt: new Date(Date.now() + 7 * 86400000) } })
  res.cookie('atelier_session', secret, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 86400000 })
}
const attempts = new Map<string, { count: number; reset: number }>()
export function rateLimit(req: Request, res: Response, next: NextFunction) {
  const key = `${req.ip}:${req.path}`
  const now = Date.now()
  for (const [entry, record] of attempts) if (record.reset < now) attempts.delete(entry)
  const record = attempts.get(key) ?? { count: 0, reset: now + 15 * 60000 }
  record.count++
  attempts.set(key, record)
  if (record.count > 25) { res.status(429).json({ message: 'Too many requests. Please try again in 15 minutes.' }); return }
  next()
}
export const publicCustomer = (user: { id: string; email: string; name: string; role: string; emailVerified?: boolean; guestEmail?: string | null; passwordEnabled?: boolean; supabaseUserId?: string | null }) => ({ id: user.id, email: user.guestEmail ?? user.email, name: user.name, role: user.role, emailVerified: user.emailVerified ?? false, isGuest: Boolean(user.guestEmail), hasPassword: user.passwordEnabled ?? true, googleConnected: Boolean(user.supabaseUserId) })
export function delivery(value: unknown) {
  if (!value || typeof value !== 'object') throw new HttpError(400, 'Delivery address is required.')
  const data = value as Record<string, unknown>
  const result = {
    name: text(data.name, 'Recipient', 2, 100), phone: text(data.phone, 'Phone', 7, 25),
    line1: text(data.line1, 'Street address', 5, 200), line2: text(data.line2 ?? '', 'Address line 2', 0, 200),
    city: text(data.city, 'City', 2, 100), province: text(data.province, 'Province', 2, 100),
    postalCode: text(data.postalCode, 'Postal code', 4, 4), country: text(data.country ?? 'PH', 'Country', 2, 2),
  }
  if (result.country !== 'PH' || !/^\d{4}$/.test(result.postalCode) || !/^\+?[\d ()-]{7,25}$/.test(result.phone)) throw new HttpError(400, 'Enter a valid Philippine address, four-digit postal code, and phone number.')
  return result
}
export type BagLine = { productId: string; size: string; color: string; quantity: number }
export function bag(value: unknown): BagLine[] {
  if (!Array.isArray(value) || value.length > 100) throw new HttpError(400, 'Your bag can contain up to 100 selections.')
  const lines = value.map((line) => ({ productId: text(line?.productId, 'Product'), size: text(line?.size, 'Size', 1, 30), color: text(line?.color, 'Color', 1, 50), quantity: integer(line?.quantity, 'Quantity', 1, 999) }))
  if (new Set(lines.map((line) => JSON.stringify([line.productId, line.size, line.color]))).size !== lines.length) throw new HttpError(400, 'Duplicate bag selections are not allowed.')
  return lines
}

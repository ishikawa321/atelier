import { createHash } from 'node:crypto'
import { Router } from 'express'
import type { Request } from 'express'
import { prisma } from './lib/prisma.js'
import { customer, email, hash, HttpError, newSession, passwordHash, rateLimit, sessionToken, token } from './security.js'

// Only the project's public key is needed; Google OAuth secrets stay in Supabase.
const projectUrl = () => (process.env.SUPABASE_URL ?? 'https://irgbajayqgsruibmjtbp.supabase.co').replace(/\/$/, '')
const publicKey = () => process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY
const origin = () => process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173'
const callbackUrl = () => process.env.GOOGLE_AUTH_CALLBACK_URL ?? `${origin()}/api/accounts/google/callback`
const cookieName = 'atelier_google_flow'
const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/api/accounts/google', maxAge: 10 * 60000 })
function configured() {
  if (!publicKey()) return false
  try {
    const project = new URL(projectUrl())
    const callback = new URL(callbackUrl())
    return project.protocol === 'https:' && (callback.protocol === 'https:' || (callback.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(callback.hostname)))
  } catch { return false }
}
let settingsCache: { key: string; enabled: boolean; expiresAt: number } | null = null
async function providerReady() {
  if (!configured()) return false
  const key = hash(`${projectUrl()}:${publicKey()}`)
  if (settingsCache?.key === key && settingsCache.expiresAt > Date.now()) return settingsCache.enabled
  try {
    const response = await fetch(`${projectUrl()}/auth/v1/settings`, { headers: { apikey: publicKey()! }, signal: AbortSignal.timeout(5000) })
    const settings = response.ok ? await response.json() as { external?: { google?: boolean } } : null
    const enabled = settings?.external?.google === true
    settingsCache = { key, enabled, expiresAt: Date.now() + 60000 }
    return enabled
  } catch { return false }
}
function flowCookie(req: Request) {
  return (req.headers.cookie ?? '').split(';').map((entry) => entry.trim()).find((entry) => entry.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1) ?? ''
}
type SupabaseUser = { id: string; email?: string; email_confirmed_at?: string; app_metadata?: { provider?: string; providers?: string[] }; identities?: { provider: string }[]; user_metadata?: { full_name?: string; name?: string } }
async function exchange(code: string, verifier: string): Promise<SupabaseUser> {
  const headers = { apikey: publicKey()!, 'Content-Type': 'application/json' }
  const response = await fetch(`${projectUrl()}/auth/v1/token?grant_type=pkce`, { method: 'POST', headers, body: JSON.stringify({ auth_code: code, code_verifier: verifier }), signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new HttpError(401, 'Google sign-in could not be verified. Please try again.')
  const result = await response.json() as { access_token?: string }
  if (typeof result.access_token !== 'string' || !result.access_token) throw new HttpError(401, 'Google sign-in did not return a valid session.')
  // Revalidate with Supabase Auth; never trust browser profile data or decode a JWT without verification.
  const verified = await fetch(`${projectUrl()}/auth/v1/user`, { headers: { apikey: publicKey()!, Authorization: `Bearer ${result.access_token}` }, signal: AbortSignal.timeout(10000) })
  if (!verified.ok) throw new HttpError(401, 'Google identity could not be verified.')
  const user = await verified.json() as SupabaseUser
  if (!user || typeof user.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user.id) || !user.email_confirmed_at || !user.identities?.some((identity) => identity.provider === 'google')) throw new HttpError(401, 'A verified Google email is required.')
  email(user.email)
  return user
}
export async function requireRecentGoogle(req: Request) {
  const session = await prisma.session.findUnique({ where: { tokenHash: hash(sessionToken(req)) } })
  if (!session || session.authProvider !== 'google' || session.expiresAt < new Date() || session.authenticatedAt.getTime() < Date.now() - 10 * 60000) throw new HttpError(403, 'Sign in with Google again before changing account security settings.')
}

export const googleAuth = Router()
googleAuth.get('/config', async (_req, res) => res.json({ enabled: await providerReady() }))
googleAuth.post('/start', rateLimit, async (req, res) => {
  if (!await providerReady()) throw new HttpError(503, 'Google sign-in is temporarily unavailable. You can sign in with email.')
  const intent = req.body?.intent ?? 'signin'
  if (!['signin', 'link', 'reauth'].includes(intent)) throw new HttpError(400, 'Invalid sign-in request.')
  const current = intent !== 'signin' ? await customer(req) : null
  if (current?.guestEmail) throw new HttpError(400, 'Create a customer account before connecting Google.')
  if (intent === 'reauth' && !current?.supabaseUserId) throw new HttpError(400, 'Connect Google before using it to confirm your identity.')
  const secret = token()
  const verifier = token()
  await prisma.$transaction(async (tx) => {
    await tx.oAuthAttempt.deleteMany({ where: { OR: [{ expiresAt: { lt: new Date() } }, { tokenHash: hash(flowCookie(req)) }] } })
    await tx.oAuthAttempt.create({ data: { tokenHash: hash(secret), verifier, intent, customerId: current?.id, sessionHash: current ? hash(sessionToken(req)) : null, expiresAt: new Date(Date.now() + 10 * 60000) } })
  })
  const url = new URL(`${projectUrl()}/auth/v1/authorize`)
  url.search = new URLSearchParams({ provider: 'google', redirect_to: callbackUrl(), scopes: 'openid email profile', code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 's256', prompt: 'select_account' }).toString()
  res.cookie(cookieName, secret, cookieOptions()).json({ url: url.toString() })
})
googleAuth.get('/callback', rateLimit, async (req, res) => {
  const destination = new URL('/account', origin())
  res.set('Referrer-Policy', 'no-referrer')
  res.clearCookie(cookieName, { ...cookieOptions(), maxAge: undefined })
  try {
    if (!configured()) throw new HttpError(503, 'not_configured')
    const secret = flowCookie(req)
    if (!/^[a-f0-9]{64}$/.test(secret)) throw new HttpError(400, 'expired')
    const attempt = await prisma.$transaction(async (tx) => {
      const entry = await tx.oAuthAttempt.findUnique({ where: { tokenHash: hash(secret) } })
      if (!entry || entry.expiresAt <= new Date()) throw new HttpError(400, 'expired')
      const used = await tx.oAuthAttempt.deleteMany({ where: { tokenHash: entry.tokenHash, expiresAt: { gt: new Date() } } })
      if (!used.count) throw new HttpError(400, 'expired')
      return entry
    })
    if (req.query.error) throw new HttpError(400, 'cancelled')
    if (typeof req.query.code !== 'string' || req.query.code.length > 2048 || !req.query.code) throw new HttpError(400, 'expired')
    if (attempt.customerId) {
      const session = await prisma.session.findUnique({ where: { tokenHash: attempt.sessionHash ?? '' } })
      if (!session || session.customerId !== attempt.customerId || session.expiresAt <= new Date() || hash(sessionToken(req)) !== attempt.sessionHash) throw new HttpError(401, 'expired')
    }
    const identity = await exchange(req.query.code, attempt.verifier)
    const address = email(identity.email)
    const user = await prisma.$transaction(async (tx) => {
      // Serialize first-time sign-ins and explicit linking for this identity.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${identity.id}))`
      const connected = await tx.customer.findUnique({ where: { supabaseUserId: identity.id } })
      if (attempt.intent === 'reauth') {
        if (!connected || connected.id !== attempt.customerId) throw new HttpError(409, 'wrong_google_account')
        return connected
      }
      if (attempt.intent === 'link') {
        const current = await tx.customer.findUniqueOrThrow({ where: { id: attempt.customerId! } })
        if (current.guestEmail || current.email !== address || (connected && connected.id !== current.id) || (current.supabaseUserId && current.supabaseUserId !== identity.id)) throw new HttpError(409, 'link_mismatch')
        return tx.customer.update({ where: { id: current.id }, data: { supabaseUserId: identity.id, emailVerified: true } })
      }
      if (connected) return connected
      if (await tx.customer.findUnique({ where: { email: address } })) throw new HttpError(409, 'existing_account')
      const candidate = identity.user_metadata?.full_name ?? identity.user_metadata?.name
      const name = typeof candidate === 'string' && candidate.trim() ? candidate.trim().slice(0, 100) : address.split('@')[0]!
      return tx.customer.create({ data: { email: address, name, passwordHash: await passwordHash(token()), passwordEnabled: false, supabaseUserId: identity.id, emailVerified: true } })
    })
    await newSession(req, res, user.id, 'google')
    destination.searchParams.set('google', attempt.intent === 'link' ? 'linked' : 'success')
  } catch (error) {
    const known = ['not_configured', 'expired', 'cancelled', 'existing_account', 'wrong_google_account', 'link_mismatch']
    destination.searchParams.set('google', 'error')
    destination.searchParams.set('reason', error instanceof HttpError && known.includes(error.message) ? error.message : 'failed')
  }
  res.redirect(303, destination.toString())
})

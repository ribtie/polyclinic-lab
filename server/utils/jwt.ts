import jwt from 'jsonwebtoken'
import type { H3Event } from 'h3'

export type AuthPayload = {
  id: number
  email: string
  role: string
}

const JWT_COOKIE_NAME = 'clinic_token'
/** Срок жизни JWT совпадает с таймаутом бездействия (45 мин) */
const JWT_EXPIRES_IN = '45m'
const JWT_COOKIE_MAX_AGE = 60 * 45

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is not configured')
  }
  return secret || 'dev-secret-change-me'
}

export function signAuthToken(payload: AuthPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN })
}

export function verifyAuthToken(token: string): AuthPayload {
  return jwt.verify(token, getJwtSecret()) as AuthPayload
}

export function setAuthCookie(event: H3Event, token: string) {
  setCookie(event, JWT_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: JWT_COOKIE_MAX_AGE,
    path: '/'
  })
}

export function clearAuthCookie(event: H3Event) {
  deleteCookie(event, JWT_COOKIE_NAME, { path: '/' })
}

export function getTokenFromEvent(event: H3Event): string | null {
  const authHeader = getHeader(event, 'authorization')
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7)
  }

  const cookieToken = getCookie(event, JWT_COOKIE_NAME)
  return cookieToken || null
}

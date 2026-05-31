import { getTokenFromEvent, verifyAuthToken } from '../utils/jwt'

const PUBLIC_API_PREFIXES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/check-email',
  '/api/auth/check-unique',
  '/api/categories/with-doctors',
  '/api/doctors/by-category',
  '/api/services',
  '/api/public/'
]

function isPublicApi(pathname: string) {
  return PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export default defineEventHandler((event) => {
  const rawUrl = event.node.req.url
  const pathname = rawUrl?.split('?')[0] || ''

  if (!pathname.startsWith('/api/') || isPublicApi(pathname)) {
    return
  }

  const token = getTokenFromEvent(event)
  if (!token) {
    throw createError({ statusCode: 401, message: 'Требуется авторизация' })
  }

  try {
    const payload = verifyAuthToken(token)
    event.context.auth = payload
  } catch {
    throw createError({ statusCode: 401, message: 'Сессия истекла. Войдите заново' })
  }
})

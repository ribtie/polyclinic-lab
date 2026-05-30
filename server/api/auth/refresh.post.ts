import { setAuthCookie, signAuthToken } from '../../utils/jwt'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth) {
    throw createError({ statusCode: 401, message: 'Требуется авторизация' })
  }

  const token = signAuthToken({
    id: auth.id,
    email: auth.email,
    role: auth.role
  })
  setAuthCookie(event, token)

  return {
    id: auth.id,
    email: auth.email,
    role: auth.role,
    refreshedAt: new Date().toISOString()
  }
})

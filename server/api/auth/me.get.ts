export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth) {
    throw createError({ statusCode: 401, message: 'Требуется авторизация' })
  }

  return {
    id: auth.id,
    email: auth.email,
    role: auth.role

  }
})

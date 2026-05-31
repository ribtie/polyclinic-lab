export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth || auth.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' })
  }

  const body = await readBody<{ userId?: number }>(event)
  const userId = Number(body?.userId)

  if (!Number.isFinite(userId) || userId <= 0) {
    throw createError({ statusCode: 400, message: 'Некорректный userId' })
  }

  const nitroApp = useNitroApp()
  ;(nitroApp.hooks as any).callHook('ws:broadcast', {
    type: 'SESSION_REVOKED',
    payload: {
      userId,
      reason: 'Сессия завершена администратором. Войдите заново.'
    }
  })

  return { success: true }
})

import pool from '../../../db/connection'
import { getActiveSessions } from '../../../routes/ws'

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth || auth.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' })
  }

  const sessions = getActiveSessions()
  const uniqueUserIds = Array.from(new Set(sessions.map((s) => s.userId).filter(Boolean)))

  if (uniqueUserIds.length === 0) {
    return []
  }

  const placeholders = uniqueUserIds.map(() => '?').join(', ')
  const [users] = await pool.execute(
    `SELECT id, first_name, last_name, middle_name, email, role
     FROM users
     WHERE id IN (${placeholders})`,
    uniqueUserIds
  ) as any

  const byId = new Map<number, any>()
  for (const user of users) {
    byId.set(Number(user.id), user)
  }

  return sessions
    .map((session) => {
      const user = byId.get(Number(session.userId))
      return {
        userId: session.userId,
        email: user?.email || session.email || '—',
        role: user?.role || session.role || '—',
        fullName: user
          ? `${user.last_name} ${user.first_name} ${user.middle_name || ''}`.trim()
          : `Пользователь #${session.userId}`,
        connectedAt: session.connectedAt,
        lastSeenAt: session.lastSeenAt
      }
    })
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
})

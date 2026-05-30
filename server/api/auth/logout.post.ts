import { clearAuthCookie } from '../../utils/jwt'

export default defineEventHandler((event) => {
  clearAuthCookie(event)
  return { success: true }
})

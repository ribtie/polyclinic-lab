import { LAST_ACTIVITY_COOKIE, SESSION_IDLE_MS } from '../constants/session'

export default defineNuxtPlugin(() => {
  const auth = useAuthStore()
  const lastActivityCookie = useCookie<string | null>(LAST_ACTIVITY_COOKIE, {
    maxAge: 60 * 45,
    sameSite: 'lax',
    path: '/'
  })

  let refreshInFlight = false
  let lastRefreshAt = 0
  const REFRESH_THROTTLE_MS = 2 * 60 * 1000

  function touchActivity() {
    lastActivityCookie.value = String(Date.now())
  }

  function isIdleExpired(): boolean {
    const raw = lastActivityCookie.value
    if (!raw) return false
    const last = Number(raw)
    if (!Number.isFinite(last)) return false
    return Date.now() - last > SESSION_IDLE_MS
  }

  async function refreshSession() {
    if (!auth.isLoggedIn || refreshInFlight) return
    const now = Date.now()
    if (now - lastRefreshAt < REFRESH_THROTTLE_MS) return

    refreshInFlight = true
    lastRefreshAt = now
    try {
      const data = await $fetch('/api/auth/refresh', { method: 'POST' })
      auth.user = { ...auth.user, ...data }
      touchActivity()
    } catch {
      await auth.logout()
    } finally {
      refreshInFlight = false
    }
  }

  function onUserActivity() {
    if (!auth.isLoggedIn) return
    touchActivity()
    refreshSession()
  }

  function checkIdle() {
    if (!auth.isLoggedIn) return
    if (isIdleExpired()) {
      auth.logout()
    }
  }

  const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'] as const
  events.forEach((eventName) => {
    window.addEventListener(eventName, onUserActivity, { passive: true })
  })

  watch(
    () => auth.isLoggedIn,
    (loggedIn) => {
      if (loggedIn) {
        touchActivity()
        refreshSession()
      }
    },
    { immediate: true }
  )

  const intervalId = window.setInterval(checkIdle, 60 * 1000)
  checkIdle()

  return () => {
    window.clearInterval(intervalId)
    events.forEach((eventName) => {
      window.removeEventListener(eventName, onUserActivity)
    })
  }
})

export default defineNuxtPlugin((nuxtApp) => {
  if (import.meta.server) return
  const auth = useAuthStore()

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const ws = new WebSocket(`${protocol}//${window.location.host}/ws`)

  const syncAuthToSocket = () => {
    if (ws.readyState !== WebSocket.OPEN || !auth.user?.id) return
    ws.send(
      JSON.stringify({
        type: 'AUTH_SYNC',
        payload: {
          userId: auth.user.id,
          role: auth.user.role,
          email: auth.user.email
        }
      })
    )
  }

  ws.onopen = () => {
    syncAuthToSocket()
  }

  watch(
    () => auth.user?.id,
    () => {
      syncAuthToSocket()
    }
  )

  ws.onmessage = (event) => {
    try {
      const message = JSON.parse(event.data)

      if (message.type === 'DATA_MUTATED') {
        const targetUrl = message.payload?.url || ''
        const scopes = message.payload?.scopes as string[] | undefined
        const cacheKeys = Object.keys(nuxtApp.payload?.data ?? {})

        window.dispatchEvent(
          new CustomEvent('clinic:data-mutated', {
            detail: { url: targetUrl, scopes }
          })
        )

        cacheKeys.forEach((key) => {
          if (targetUrl && key.startsWith(targetUrl)) {
            if (nuxtApp.payload?.data) {
              nuxtApp.payload.data[key] = undefined
            }
            clearNuxtData(key)
            refreshNuxtData(key)
          }
        })
      }

      if (message.type === 'SESSION_REVOKED' && message.payload?.userId) {
        if (auth.user?.id === Number(message.payload.userId)) {
          auth.logout({
            reason: message.payload.reason || 'Сессия завершена администратором. Войдите заново.'
          })
        }
      }
    } catch (e) {
      console.error('WS Error:', e)
    }
  }
})
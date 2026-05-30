function appointmentMutationScopes(pathname: string): string[] | undefined {
  if (
    /\/appointment/i.test(pathname) ||
    /\/medical-record/i.test(pathname) ||
    pathname.startsWith('/api/appointments')
  ) {
    return ['appointments']
  }
  return undefined
}

export default defineEventHandler((event) => {
  const method = event.node.req.method
  const rawUrl = event.node.req.url

  if (rawUrl && rawUrl.startsWith('/api/') && method !== 'GET') {
    const pathname = rawUrl.split('?')[0] || ''
    const basePath = pathname.replace(/\/\d+$/, '')
    const scopes = appointmentMutationScopes(pathname)

    event.node.res.on('finish', () => {
      const statusCode = event.node.res.statusCode

      if (statusCode >= 200 && statusCode < 300) {
        const nitroApp = useNitroApp()
        const payload: { url: string; scopes?: string[] } = { url: basePath }
        if (scopes?.length) payload.scopes = scopes

        console.log(`[WS Server] Данные изменены: ${pathname} → ${basePath}`, scopes || '')
        ;(nitroApp.hooks as any).callHook('ws:broadcast', {
          type: 'DATA_MUTATED',
          payload
        })
      }
    })
  }
})
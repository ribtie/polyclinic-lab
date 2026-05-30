type SessionMeta = {
  userId: number
  role?: string
  email?: string
  connectedAt: string
  lastSeenAt: string
}

const activePeers = new Set<any>()
const peerSessions = new Map<any, SessionMeta>()

export default defineWebSocketHandler({
  open(peer) {
    activePeers.add(peer)
    console.log(`[WS Server] Новый клиент подключен. Всего окон: ${activePeers.size}`)
  },
  message(peer, message) {
    try {
      const payload = typeof message.text === 'function' ? message.text() : ''
      if (!payload) return

      const data = JSON.parse(payload)
      if (data?.type === 'AUTH_SYNC' && Number.isFinite(Number(data.payload?.userId))) {
        const now = new Date().toISOString()
        peerSessions.set(peer, {
          userId: Number(data.payload.userId),
          role: data.payload.role,
          email: data.payload.email,
          connectedAt: peerSessions.get(peer)?.connectedAt || now,
          lastSeenAt: now
        })
      }
    } catch {
      // ignore malformed socket payloads
    }
  },
  close(peer) {
    activePeers.delete(peer)
    peerSessions.delete(peer)
  }
})

export function broadcastToAll(data: any) {
  const messageString = JSON.stringify(data)
  
  // ВРЕМЕННЫЙ ЛОГ: Проверяем, сколько клиентов должны получить сообщение
  console.log(`[WS Server] Рассылка сообщения для ${activePeers.size} клиентов:`, data)

  for (const peer of activePeers) {
    try {
      peer.send(messageString)
    } catch (e) {
      activePeers.delete(peer)
      peerSessions.delete(peer)
    }
  }
}

export function getActiveSessions() {
  return Array.from(peerSessions.values())
}
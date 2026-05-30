/** Рассылка WebSocket-события об изменении данных (в т.ч. статусов приёмов). */
export function notifyDataMutated(payload: { url?: string; scopes?: string[] }) {
  const nitroApp = useNitroApp()
  ;(nitroApp.hooks as any).callHook('ws:broadcast', {
    type: 'DATA_MUTATED',
    payload
  })
}

/** Любое изменение приёмов — регистратура и врач должны обновить списки. */
export function notifyAppointmentsMutated(sourceUrl?: string) {
  notifyDataMutated({
    url: sourceUrl || '/api/reception/appointments',
    scopes: ['appointments']
  })
}

export type ClinicDataMutatedDetail = {
  url?: string
  scopes?: string[]
}

export function isAppointmentsMutation(detail?: ClinicDataMutatedDetail | null) {
  if (!detail) return false
  if (detail.scopes?.includes('appointments')) return true
  const url = detail.url || ''
  return /\/appointment|\/medical-record/i.test(url)
}

/**
 * Подписка на WebSocket (clinic:data-mutated) + опциональный polling.
 * Для страниц, где данные грузятся через $fetch в ref (не useFetch).
 */
export function useClinicRealtimeRefresh(
  onRefresh: () => void | Promise<void>,
  options?: { pollIntervalMs?: number; appointmentsOnly?: boolean }
) {
  const appointmentsOnly = options?.appointmentsOnly ?? false
  const pollIntervalMs = options?.pollIntervalMs ?? 12000

  function handleRealtimeUpdate(event: Event) {
    const detail = (event as CustomEvent<ClinicDataMutatedDetail>).detail
    if (appointmentsOnly && !isAppointmentsMutation(detail)) return
    void onRefresh()
  }

  let pollTimer: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    window.addEventListener('clinic:data-mutated', handleRealtimeUpdate as EventListener)
    if (pollIntervalMs > 0) {
      pollTimer = setInterval(() => void onRefresh(), pollIntervalMs)
    }
  })

  onBeforeUnmount(() => {
    window.removeEventListener('clinic:data-mutated', handleRealtimeUpdate as EventListener)
    if (pollTimer) clearInterval(pollTimer)
  })
}

type ToastType = 'error' | 'success' | 'info'

const toastMessage = ref('')
const toastType = ref<ToastType>('info')
let toastTimer: ReturnType<typeof setTimeout> | null = null

export function useAppToast() {
  const showToast = (message: string, type: ToastType = 'info') => {
    toastMessage.value = message
    toastType.value = type

    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      if (toastMessage.value === message) {
        toastMessage.value = ''
      }
    }, 5000)
  }

  const clearToast = () => {
    toastMessage.value = ''
    if (toastTimer) {
      clearTimeout(toastTimer)
      toastTimer = null
    }
  }

  return {
    toastMessage,
    toastType,
    showToast,
    clearToast
  }
}

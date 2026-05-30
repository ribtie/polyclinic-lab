export function useAdminError() {
  const errorMessage = ref('')

  const showError = (message: string) => {
    errorMessage.value = message
    setTimeout(() => {
      if (errorMessage.value === message) {
        errorMessage.value = ''
      }
    }, 5000)
  }

  return { errorMessage, showError }
}

type ConfirmState = {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  resolve: ((value: boolean) => void) | null
}

const confirmState = reactive<ConfirmState>({
  open: false,
  title: 'Подтверждение',
  message: '',
  confirmLabel: 'Да',
  cancelLabel: 'Отмена',
  resolve: null
})

export function useAppConfirm() {
  const confirm = (
    message: string,
    options?: { title?: string; confirmLabel?: string; cancelLabel?: string }
  ): Promise<boolean> => {
    return new Promise((resolve) => {
      confirmState.open = true
      confirmState.title = options?.title || 'Подтверждение'
      confirmState.message = message
      confirmState.confirmLabel = options?.confirmLabel || 'Да'
      confirmState.cancelLabel = options?.cancelLabel || 'Отмена'
      confirmState.resolve = resolve
    })
  }

  const acceptConfirm = () => {
    confirmState.resolve?.(true)
    closeConfirm()
  }

  const rejectConfirm = () => {
    confirmState.resolve?.(false)
    closeConfirm()
  }

  const closeConfirm = () => {
    confirmState.open = false
    confirmState.resolve = null
  }

  return {
    confirmState,
    confirm,
    acceptConfirm,
    rejectConfirm
  }
}

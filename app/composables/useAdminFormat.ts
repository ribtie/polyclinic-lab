export function useAdminFormat() {
  const validatePhone = (val: string) => val.replace(/\D/g, '')

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('ru-RU')
  }

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleString('ru-RU')
  }

  return { validatePhone, formatDate, formatDateTime }
}

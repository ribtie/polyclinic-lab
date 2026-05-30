<template>
  <div class="visit-history">
    <h3 v-if="title" class="visit-history__title">{{ title }}</h3>

    <div v-if="loading" class="visit-history__empty">Загрузка...</div>
    <p v-else-if="!items.length" class="visit-history__empty">{{ emptyText }}</p>

    <div v-else class="visit-history__scroll">
      <table class="visit-history__table">
        <thead>
          <tr>
            <th>Дата</th>
            <th>Жалобы</th>
            <th>Предварительный диагноз</th>
            <th>Лечение</th>
            <th>Окончательный диагноз</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in items" :key="row.id">
            <td class="col-date">{{ formatVisitDateTime(row.visit_date) }}</td>
            <td>{{ row.complaint || '—' }}</td>
            <td>{{ row.preliminary_diagnosis || '—' }}</td>
            <td>{{ row.treatment || '—' }}</td>
            <td>{{ row.final_diagnosis || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
export type MedicalRecordSheet = {
  id: number
  complaint?: string | null
  preliminary_diagnosis?: string | null
  treatment?: string | null
  final_diagnosis?: string | null
  visit_date?: string | Date | null
}

const props = withDefaults(
  defineProps<{
    items: MedicalRecordSheet[]
    title?: string
    loading?: boolean
    emptyText?: string
  }>(),
  {
    title: 'Предыдущие приёмы',
    loading: false,
    emptyText: 'Записей пока нет.'
  }
)

const RU_MONTHS_FULL = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
]

function formatVisitDateTime(dateInput: MedicalRecordSheet['visit_date']) {
  if (!dateInput) return '—'

  const raw = typeof dateInput === 'string' ? dateInput : dateInput.toISOString()
  const [datePart, timePart] = raw.replace('T', ' ').split(' ')
  const [y, m, d] = datePart.split('-').map(Number)
  if (!y || !m || !d) return raw

  const time = timePart ? timePart.slice(0, 5) : ''
  const dateStr = `${d} ${RU_MONTHS_FULL[m - 1]} ${y}`
  return time ? `${dateStr}, ${time}` : dateStr
}
</script>

<style scoped>
.visit-history__title {
  margin: 0 0 12px;
  font-size: 16px;
}

.visit-history__empty {
  margin: 0;
  color: #6b7280;
  font-size: 14px;
}

.visit-history__scroll {
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.visit-history__table {
  width: 100%;
  min-width: 640px;
  border-collapse: collapse;
  font-size: 13px;
}

.visit-history__table th,
.visit-history__table td {
  padding: 10px 12px;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid #e5e7eb;
}

.visit-history__table th {
  background: #f3f4f6;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.visit-history__table tbody tr:last-child td {
  border-bottom: none;
}

.visit-history__table tbody tr:hover {
  background: #f9fafb;
}

.col-date {
  white-space: nowrap;
  color: #1d4ed8;
  font-weight: 500;
}
</style>

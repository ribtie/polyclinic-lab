<template>
  <div class="schedule-page">
    <h1 class="title">Расписание врачей</h1>
    <p class="subtitle">Строки - врачи, столбцы - дни недели</p>

    <div v-if="pending" class="state">Загрузка...</div>
    <div v-else-if="errorText" class="state state-error">{{ errorText }}</div>
    <div v-else-if="doctorRows.length === 0" class="state">Расписание пока не заполнено.</div>

    <div v-else class="table-wrap">
      <table class="schedule-table">
        <thead>
          <tr>
            <th>Врач</th>
            <th v-for="day in weekDays" :key="day.id">{{ day.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="doctor in doctorRows" :key="doctor.id">
            <td class="doctor-cell">
              <div class="doctor-name">{{ doctor.fullName }}</div>
              <div class="doctor-position">{{ doctor.positionTitle || 'Врач' }}</div>
            </td>
            <td v-for="day in weekDays" :key="`${doctor.id}-${day.id}`">
              <div v-if="doctor.week[day.id].length === 0" class="empty-slot">-</div>
              <div v-else class="slot-list">
                <div v-for="slot in doctor.week[day.id]" :key="slot.id" class="slot-item">
                  <span class="slot-time">{{ slot.startTime }}-{{ slot.endTime }}</span>
                  <span class="slot-room">каб. {{ slot.roomNumber || '-' }}</span>
                </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
type RawSchedule = {
  doctor_id: number
  schedule_id: number
  first_name: string
  last_name: string
  middle_name: string | null
  position_title: string | null
  day_of_week: number
  start_time: string
  end_time: string
  room_number: string | null
}

const dayNames: Record<number, string> = {
  1: 'Понедельник',
  2: 'Вторник',
  3: 'Среда',
  4: 'Четверг',
  5: 'Пятница',
  6: 'Суббота',
  7: 'Воскресенье'
}

const weekDays = [
  { id: 1, label: 'Пн' },
  { id: 2, label: 'Вт' },
  { id: 3, label: 'Ср' },
  { id: 4, label: 'Чт' },
  { id: 5, label: 'Пт' },
  { id: 6, label: 'Сб' },
  { id: 7, label: 'Вс' }
]

const { data, pending, error } = await useFetch<RawSchedule[]>('/api/public/doctors-schedule')

const errorText = computed(() => {
  if (!error.value) return ''
  return 'Не удалось загрузить расписание'
})

const doctorRows = computed(() => {
  const map = new Map<number, any>()
  for (const row of data.value || []) {
    if (!map.has(row.doctor_id)) {
      const week = {
        1: [] as any[],
        2: [] as any[],
        3: [] as any[],
        4: [] as any[],
        5: [] as any[],
        6: [] as any[],
        7: [] as any[]
      }

      map.set(row.doctor_id, {
        id: row.doctor_id,
        fullName: `${row.last_name} ${row.first_name} ${row.middle_name || ''}`.trim(),
        positionTitle: row.position_title,
        week
      })
    }

    map.get(row.doctor_id).week[row.day_of_week].push({
      id: row.schedule_id,
      startTime: row.start_time?.slice(0, 5),
      endTime: row.end_time?.slice(0, 5),
      roomNumber: row.room_number
    })
  }

  return Array.from(map.values()).sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
})
</script>

<style scoped>
.schedule-page {
  max-width: 1300px;
  margin: 28px auto;
  padding: 0 16px 24px;
  font-family: sans-serif;
}

.title {
  margin: 0 0 8px;
}

.subtitle {
  margin: 0 0 18px;
  color: #6b7280;
}

.state {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 14px;
}

.state-error {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fef2f2;
}

.table-wrap {
  overflow-x: auto;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #ffffff;
}

.schedule-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 980px;
}

.schedule-table th {
  background: #f3f4f6;
  color: #374151;
  font-weight: 700;
  text-align: left;
  padding: 12px;
  border-bottom: 1px solid #e5e7eb;
}

.schedule-table td {
  vertical-align: top;
  padding: 12px;
  border-top: 1px solid #f1f5f9;
}

.doctor-cell {
  min-width: 220px;
  background: #fcfcfd;
}

.doctor-name {
  font-weight: 700;
  color: #111827;
}

.doctor-position {
  margin-top: 4px;
  font-size: 13px;
  color: #6b7280;
}

.empty-slot {
  color: #9ca3af;
}

.slot-list {
  display: grid;
  gap: 8px;
}

.slot-item {
  background: #eff6ff;
  border: 1px solid #dbeafe;
  border-radius: 8px;
  padding: 7px 8px;
  display: grid;
  gap: 2px;
}

.slot-time {
  font-weight: 600;
  color: #1e3a8a;
}

.slot-room {
  font-size: 12px;
  color: #1d4ed8;
}
</style>

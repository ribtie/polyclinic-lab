<template>
  <div style="max-width: 900px; margin: 40px auto; font-family: sans-serif;">
    <h1>Моё расписание</h1>

    <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin-bottom: 24px; border: 1px solid #eee;">
      <h3 style="margin-top: 0;">Добавить смену</h3>
        <form @submit.prevent="addSchedule" style="display: grid; grid-template-columns: 1fr 110px 110px 1fr auto; gap: 12px; align-items: end; flex-wrap: wrap;">
  
        <div>
            <label>День недели</label>
            <select v-model="form.dayOfWeek" required style="width: 100%; padding: 8px;">
            <option value="1">Понедельник</option>
            <option value="2">Вторник</option>
            <option value="3">Среда</option>
            <option value="4">Четверг</option>
            <option value="5">Пятница</option>
            <option value="6">Суббота</option>
            <option value="7">Воскресенье</option>
            </select>
        </div>

        <div>
            <label>Начало</label>
            <select v-model="form.startTime" required style="width: 100%; padding: 8px;">
            <option v-for="t in timeOptions" :key="t" :value="t">{{ t }}</option>
            </select>
        </div>

        <div>
            <label>Конец</label>
            <select v-model="form.endTime" required style="width: 100%; padding: 8px;">
            <option v-for="t in timeOptions" :key="t" :value="t">{{ t }}</option>
            </select>
        </div>

        <div>
            <label>Кабинет</label>
            <select v-model="form.roomId" required style="width: 100%; min-width: 180px; padding: 8px; box-sizing: border-box;">
            <option disabled value="">Выберите кабинет</option>
            <option v-for="room in rooms" :key="room.id" :value="room.id">
                {{ room.room_number }} — {{ room.name }}
            </option>
            </select>
        </div>

        <button type="submit" :disabled="loading || !isTimeValid" style="padding: 8px 16px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; white-space: nowrap;">
            {{ loading ? '...' : 'Добавить' }}
        </button>

        </form>
      <p v-if="error" style="color: #dc3545; margin-top: 12px; font-weight: 500;">{{ error }}</p>
      <p v-if="!isTimeValid && form.startTime && form.endTime" style="color: #dc3545; margin-top: 8px; font-size: 13px;">
        Время окончания должно быть позже времени начала
      </p>
    </div>

    <div v-if="schedules.length > 0">
      <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <thead style="background: #007bff; color: white;">
          <tr>
            <th style="padding: 12px; text-align: left;">День</th>
            <th style="padding: 12px; text-align: left;">Время</th>
            <th style="padding: 12px; text-align: left;">Кабинет</th>
            <th style="padding: 12px; text-align: right;">Действие</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in schedules" :key="item.id" style="border-bottom: 1px solid #eee;">
            <td style="padding: 12px;">{{ dayNames[item.day_of_week] }}</td>
            <td style="padding: 12px;">{{ formatTime(item.start_time) }} – {{ formatTime(item.end_time) }}</td>
            <td style="padding: 12px; font-weight: 500;">
            {{ item.room_number ? item.room_number + ' — ' : '' }}{{ item.room_name || 'Кабинет #' + item.room_id }}
            </td>
            <td style="padding: 12px; text-align: right;">
              <template v-if="scheduleIdToDelete !== item.id">
                <button @click="confirmDelete(item.id)" style="background: #dc3545; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">
                  Удалить
                </button>
              </template>
              <template v-else>
                <span style="font-size: 13px; color: #dc3545; font-weight: bold; margin-right: 8px;">Удалить смену?</span>
                <button @click="removeSchedule(item.id)" style="background: #dc3545; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px; margin-right: 4px;">Да</button>
                <button @click="cancelDelete" style="background: #6c757d; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px;">Нет</button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else style="text-align: center; padding: 40px; color: #666;">
      У вас пока нет настроенных смен. Добавьте первую выше.
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';

const auth = useAuthStore();
const router = useRouter();

onMounted(() => {
  if (!auth.user || (auth.user.role !== 'doctor' && auth.user.role !== 'admin')) {
    router.push('/dashboard');
  }
});

const dayNames: Record<number, string> = {
  1: 'Понедельник', 2: 'Вторник', 3: 'Среда', 4: 'Четверг',
  5: 'Пятница', 6: 'Суббота', 7: 'Воскресенье'
};

const timeOptions = ref<string[]>([]);
onMounted(() => {
  const options: string[] = [];
  for (let h = 9; h <= 20; h++) {
    for (let m = 0; m < 60; m += 30) {
      if (h === 20 && m > 0) break;
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      options.push(`${hh}:${mm}`);
    }
  }
  timeOptions.value = options;
});

const rooms = ref<any[]>([]);
const schedules = ref<any[]>([]);
const loading = ref(false);
const error = ref('');
const scheduleIdToDelete = ref<number | null>(null);

const form = ref({
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '09:30',
  roomId: '' as number | string
});

const isTimeValid = computed(() => {
  if (!form.value.startTime || !form.value.endTime) return true;
  return form.value.startTime < form.value.endTime;
});

const formatTime = (t: string) => t ? t.substring(0, 5) : '';

async function fetchData() {
  try {
    const [roomsRes, scheduleRes] = await Promise.all([
      $fetch('/api/rooms'),
      $fetch('/api/schedule')
    ]);
    rooms.value = roomsRes;
    schedules.value = scheduleRes;
  } catch (e) {
    console.error('Ошибка загрузки данных:', e);
  }
}

onMounted(fetchData);

async function addSchedule() {
  error.value = '';
  
  if (!isTimeValid.value) {
    error.value = 'Время окончания должно быть позже времени начала';
    return;
  }

  loading.value = true;
  try {
    await $fetch('/api/schedule', {
      method: 'POST',
      body: {
        dayOfWeek: Number(form.value.dayOfWeek),
        startTime: form.value.startTime,
        endTime: form.value.endTime,
        roomId: Number(form.value.roomId)
      }
    });
    await fetchData();
    form.value.startTime = '09:00';
    form.value.endTime = '09:30';
  } catch (e: any) {
    error.value = e.data?.message || e.message || 'Ошибка при сохранении';
  } finally {
    loading.value = false;
  }
}

function confirmDelete(id: number) {
  error.value = '';
  scheduleIdToDelete.value = id;
}

function cancelDelete() {
  scheduleIdToDelete.value = null;
}

async function removeSchedule(id: number) {
  error.value = '';

  try {
    await $fetch(`/api/schedule/${id}`, {
      method: 'DELETE'
    });
    scheduleIdToDelete.value = null;
    await fetchData();
  } catch (e: any) {
    scheduleIdToDelete.value = null;
    error.value = e.data?.message || e.message || 'Невозможно удалить смену';
  }
}
</script>
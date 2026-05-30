<template>
  <div style="max-width: 800px; margin: 40px auto; font-family: sans-serif;">
    <h1>Запись на приём</h1>

    <div v-if="error" style="color: #721c24; background: #f8d7da; padding: 12px; margin-bottom: 16px; border-radius: 4px; border: 1px solid #f5c6cb;">
      {{ error }}
    </div>
    <div v-if="success" style="color: #155724; background: #d4edda; padding: 12px; margin-bottom: 16px; border-radius: 4px; border: 1px solid #c3e6cb;">
      {{ success }}
      <br /><NuxtLink to="/dashboard" style="color: #004085; font-weight: bold;">Вернуться в кабинет</NuxtLink>
    </div>

    <!-- Шаг 1: Категория -->
    <div style="margin-bottom: 20px;">
      <label style="font-weight: bold;">1. Выберите направление</label><br />
      <select v-model="selectedCategory" @change="fetchDoctors" style="width: 100%; padding: 10px; margin-top: 8px;">
        <option disabled value="">Загрузка категорий...</option>
        <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
      </select>
    </div>

    <!-- Шаг 2: Врач -->
    <div v-if="doctors.length > 0" style="margin-bottom: 20px;">
      <label style="font-weight: bold;">2. Выберите врача</label><br />
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-top: 8px;">
        <div v-for="doc in doctors" :key="doc.id" 
             @click="selectDoctor(doc)"
             :style="{ padding: '12px', border: selectedDoctor?.id === doc.id ? '2px solid #007bff' : '1px solid #ddd', borderRadius: '8px', cursor: 'pointer', background: selectedDoctor?.id === doc.id ? '#f0f7ff' : '#fff' }">
          <strong>{{ doc.last_name }} {{ doc.first_name }}</strong><br />
          <small style="color: #666;">{{ doc.position_title }}</small>
        </div>
      </div>
    </div>

    <!-- Шаг 3: Кастомный календарь + Время -->
    <div v-if="selectedDoctor" style="margin-bottom: 20px;">
      <label style="font-weight: bold;">3. Выберите дату и время</label>
      
      <div style="background: #fff; border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-top: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <button @click="changeMonth(-1)" :disabled="!canPrevMonth" style="background: none; border: 1px solid #ccc; padding: 4px 8px; cursor: pointer; border-radius: 4px;">‹ Назад</button>
          <strong>{{ calendarMonthName }}</strong>
          <button @click="changeMonth(1)" :disabled="!canNextMonth" style="background: none; border: 1px solid #ccc; padding: 4px 8px; cursor: pointer; border-radius: 4px;">Вперёд ›</button>
        </div>

        <div style="display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; margin-bottom: 8px; color: #666; font-size: 13px; font-weight: 500;">
          <div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div>Сб</div><div>Вс</div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px;">
          <div v-for="n in emptyDaysStart" :key="'e-'+n"></div>
          <button v-for="day in monthDays" :key="day.dateStr"
                  @click="day.available ? selectDate(day.dateStr) : null"
                  :disabled="!day.available"
                  :class="['cal-day', day.statusClass, { selected: selectedDate === day.dateStr }]">
            {{ day.dayNum }}
          </button>
        </div>
        
        <div style="margin-top: 12px; font-size: 12px; color: #555; display: flex; gap: 12px;">
          <span class="legend-available">Есть места</span>
          <span class="legend-busy">Нет мест / не работает</span>
          <span class="legend-past">Прошлое / недоступно</span>
        </div>
      </div>

      <div v-if="slotsLoading" style="margin-top: 12px; color: #666;">Загрузка свободных окон...</div>
      <div v-else-if="availableSlots.length === 0 && selectedDate" style="margin-top: 12px; color: #dc3545;">
         Нет свободных мест на выбранную дату.
      </div>
      <div v-else-if="availableSlots.length > 0" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px;">
        <button v-for="slot in availableSlots" :key="slot" 
                @click="selectedSlot = slot"
                :style="{ padding: '8px 16px', border: selectedSlot === slot ? '2px solid #28a745' : '1px solid #ccc', borderRadius: '6px', cursor: 'pointer', background: selectedSlot === slot ? '#e6f4ea' : '#fff', color: selectedSlot === slot ? '#155724' : '#333' }">
          {{ slot }}
        </button>
      </div>
    </div>

    <!-- Шаг 4: Подтверждение -->
    <div v-if="selectedSlot" style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin-top: 24px;">
      <h3 style="margin-top: 0;">Подтверждение записи</h3>
      <p><strong>Врач:</strong> {{ selectedDoctor?.last_name }} {{ selectedDoctor?.first_name }}</p>
      <p><strong>Дата:</strong> {{ formatDate(selectedDate) }}</p>
      <p><strong>Время:</strong> {{ selectedSlot }}</p>
      <div style="margin-bottom: 12px;">
        <label>Причина визита (необязательно)</label><br />
        <input v-model="reason" placeholder="Например: боль в зубе, консультация" style="width: 100%; padding: 8px; margin-top: 4px;" />
      </div>
      
      <!-- 🔧 Тип приёма -->
      <div style="margin-bottom: 12px;">
        <label style="font-weight: bold; display: block; margin-bottom: 4px;">Тип приёма</label>
        <select v-model="appointmentType" style="width: 100%; padding: 10px; border: 1px solid #ccc; border-radius: 6px;">
          <option value="primary">Первичный приём</option>
          <option value="followup">Повторный приём</option>
        </select>
      </div>
      
      <button @click="bookAppointment" :disabled="booking" style="padding: 12px 24px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; width: 100%;">
        {{ booking ? 'Бронирование...' : 'Подтвердить запись' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const auth = useAuthStore();
const router = useRouter();

onMounted(() => {
  if (!auth.user || auth.user.role !== 'patient') router.push('/dashboard');
  fetchCategories();
});

// 🔧 Универсальная функция: возвращает дату в формате "YYYY-MM-DD" без влияния часовых поясов
function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const today = new Date();
const todayStr = toLocalDateStr(today);

// Календарь
const calendarDate = ref(new Date(today.getFullYear(), today.getMonth(), 1));
const availabilityCache = ref<Record<string, boolean>>({});
const availabilityLoading = ref(false);

const monthDays = ref<Array<{ dateStr: string; dayNum: number; statusClass: string; available: boolean }>>([]);
const emptyDaysStart = ref(0);

const categories = ref<any[]>([]);
const doctors = ref<any[]>([]);
const availableSlots = ref<string[]>([]);
const slotsLoading = ref(false);

const selectedCategory = ref('');
const selectedDoctor = ref<any>(null);
const selectedDate = ref(todayStr);
const selectedSlot = ref('');
const reason = ref('');

// 🔧 ИСПРАВЛЕНО: Добавлены недостающие переменные
const appointmentType = ref('primary'); // Тип приёма (по умолчанию первичный)
const booking = ref(false);             // Флаг загрузки кнопки

const loading = ref(false);
const error = ref('');
const success = ref('');

// Навигация по месяцам (только текущий и следующий)
const canPrevMonth = computed(() => {
  const d = new Date(calendarDate.value);
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  return d.getTime() > thisMonth.getTime();
});

const canNextMonth = computed(() => {
  const d = new Date(calendarDate.value);
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 2, 1);
  return d.getTime() < nextMonth.getTime();
});

const calendarMonthName = computed(() => {
  return calendarDate.value.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
});

function changeMonth(delta: number) {
  const d = new Date(calendarDate.value);
  d.setMonth(d.getMonth() + delta);
  calendarDate.value = d;
  loadMonthAvailability();
}

// Загрузка доступности дней месяца
async function loadMonthAvailability() {
  if (!selectedDoctor.value) return;
  availabilityLoading.value = true;
  const year = calendarDate.value.getFullYear();
  const month = calendarDate.value.getMonth();
  
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  emptyDaysStart.value = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

  const days: typeof monthDays.value = [];
  const fetchPromises: Promise<void>[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const dateStr = toLocalDateStr(dateObj);
    const isPast = dateStr < todayStr;
    
    let statusClass = '';
    let available = false;

    if (isPast) {
      statusClass = 'disabled';
      available = false;
    } else if (availabilityCache.value[dateStr] !== undefined) {
      available = availabilityCache.value[dateStr];
      statusClass = available ? 'available' : 'unavailable';
    } else {
      fetchPromises.push(
        $fetch('/api/slots/get', { query: { doctorId: selectedDoctor.value.id, date: dateStr } })
          .then(res => {
            const hasSlots = res.slots && res.slots.length > 0;
            availabilityCache.value[dateStr] = hasSlots;
            available = hasSlots;
            statusClass = hasSlots ? 'available' : 'unavailable';
          })
          .catch(() => { availabilityCache.value[dateStr] = false; statusClass = 'unavailable'; })
      );
    }
    days.push({ dateStr, dayNum: d, statusClass, available });
  }

  monthDays.value = days;
  await Promise.all(fetchPromises);
  availabilityLoading.value = false;
  
  monthDays.value = days.map(d => ({
    ...d,
    statusClass: d.statusClass === '' ? (availabilityCache.value[d.dateStr] ? 'available' : 'unavailable') : d.statusClass,
    available: d.available || availabilityCache.value[d.dateStr] || false
  }));
}

async function fetchCategories() {
  try { categories.value = await $fetch('/api/categories/with-doctors'); } catch (e) { console.error(e); }
}

async function fetchDoctors() {
  if (!selectedCategory.value) return;
  doctors.value = await $fetch('/api/doctors/by-category', { query: { categoryId: selectedCategory.value } });
  selectedDoctor.value = null;
  selectedDate.value = todayStr;
  selectedSlot.value = '';
  availableSlots.value = [];
  availabilityCache.value = {};
}

function selectDoctor(doc: any) {
  selectedDoctor.value = doc;
  selectedSlot.value = '';
  calendarDate.value = new Date(today.getFullYear(), today.getMonth(), 1);
  loadMonthAvailability();
  fetchSlots();
}

function selectDate(dateStr: string) {
  selectedDate.value = dateStr;
  selectedSlot.value = '';
  fetchSlots();
}

async function fetchSlots() {
  if (!selectedDoctor.value || !selectedDate.value) return;
  slotsLoading.value = true;
  try {
    const res = await $fetch('/api/slots/get', { 
      query: { 
        doctorId: selectedDoctor.value.id, 
        date: selectedDate.value
      } 
    });
    availableSlots.value = res.slots || [];
    if (res.message && availableSlots.value.length === 0) error.value = res.message;
    else error.value = '';
  } catch (e: any) {
    error.value = e.data?.message || 'Ошибка загрузки слотов';
    availableSlots.value = [];
  } finally { slotsLoading.value = false; }
}

async function bookAppointment() {
  if (!selectedDoctor.value || !selectedDate.value || !selectedSlot.value) {
    alert('Заполните все поля формы');
    return;
  }

  // 🔧 ИСПРАВЛЕНО: используем booking.value (объявлена выше)
  booking.value = true;
  error.value = '';
  
  try {
    await $fetch('/api/appointments/create', {
      method: 'POST',
      body: {
        doctorId: selectedDoctor.value.id,
        patientId: auth.user.id,
        date: selectedDate.value,
        time: selectedSlot.value,
        reason: reason.value,
        type: appointmentType.value // 🔧 Передаём тип приёма
      }
    });
    success.value = 'Запись успешно создана!';
    setTimeout(() => {
      router.push('/patient/my-appointments');
    }, 1500);
  } catch (e: any) {
    const errorMsg = e.data?.message || e.message || 'Неизвестная ошибка';
    console.error('Appointment error:', e);
    error.value = errorMsg;
  } finally {
    booking.value = false;
  }
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return 'Неверная дата';
  return d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
}

watch(calendarDate, () => {
  if (selectedDoctor.value) loadMonthAvailability();
});

watch(selectedDoctor, () => {
  if (selectedDoctor.value) loadMonthAvailability();
});
</script>

<style scoped>
.cal-day {
  padding: 8px; border: 1px solid #eee; background: #f8f9fa; cursor: pointer; border-radius: 4px; font-size: 14px;
  transition: all 0.2s;
}
.cal-day.available { background: #d4edda; border-color: #c3e6cb; color: #155724; }
.cal-day.unavailable { background: #f8d7da; border-color: #f5c6cb; color: #721c24; cursor: not-allowed; opacity: 0.7; }
.cal-day.disabled { background: #e9ecef; color: #adb5bd; cursor: not-allowed; opacity: 0.5; }
.cal-day.selected { outline: 3px solid #007bff; outline-offset: -3px; font-weight: bold; background: #cce5ff; }
.cal-day:hover:not(:disabled) { transform: scale(1.05); }
</style>
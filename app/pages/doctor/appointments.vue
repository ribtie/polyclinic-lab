<template>
  <div style="max-width: 1000px; margin: 40px auto; font-family: sans-serif; position: relative;">
    <h1>Мои приёмы</h1>

    <div style="display: flex; gap: 20px; flex-wrap: wrap;">
      <div style="flex: 1; min-width: 200px; background: #fff; border: 1px solid #ddd; border-radius: 12px; padding: 16px;">
        <h3 style="margin-top: 0;">Дни с записями</h3>
        <div v-if="datesLoading" style="color: #666;">Загрузка...</div>
        <div v-else-if="appointmentDates.length === 0" style="color: #666; font-size: 14px;">Нет предстоящих записей</div>
        <div v-else style="display: flex; flex-direction: column; gap: 8px;">
          <button 
            v-for="item in appointmentDates" 
            :key="item.date"
            @click="selectDate(item.date)"
            :class="['date-btn', { active: selectedDate === item.date }]"
          >
            {{ formatDateShort(item.date) }}
            <span style="font-size: 12px; color: #666; margin-left: 6px;">({{ item.count }})</span>
          </button>
        </div>
      </div>

      <div style="flex: 2; min-width: 300px;">
        <h2 style="margin-top: 0;">Приёмы на {{ formatDate(selectedDate) }}</h2>
        <div v-if="loading" style="text-align: center; padding: 40px;">Загрузка...</div>
        <div v-else-if="!selectedDate || appointments.length === 0" style="text-align: center; padding: 40px; color: #666; background: #f8f9fa; border-radius: 8px;">На эту дату записей нет</div>
        <div v-else style="display: flex; flex-direction: column; gap: 12px;">
          <div v-for="app in appointments" :key="app.id" style="background: white; padding: 16px; border-radius: 10px; border: 1px solid #eee; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
              <div>
                <div style="font-size: 14px; color: #666; margin-bottom: 4px;">
                  {{ app.time_display || '—' }} 
                  <span v-if="app.room_name" style="margin-left: 8px;">{{ app.room_number }} — {{ app.room_name }}</span>
                </div>
                <div style="font-size: 18px; font-weight: bold; margin: 4px 0;">{{ app.last_name }} {{ app.first_name }}</div>
                <div style="font-size: 14px; color: #444; margin: 4px 0;">{{ app.reason || 'Без причины' }}</div>
                <span :class="['badge', `badge-${app.status}`]">{{ statusLabels[app.status] }}</span>
              </div>
              <div style="display: flex; flex-direction: column; gap: 6px; align-items: flex-end;">
                <button v-if="app.status === 'planned'" @click="startAppointment(app.id)" class="btn-action btn-primary">Начать</button>
                <button v-if="app.status === 'in_progress'" @click="openRecordModal(app)" class="btn-action btn-warning">Завершить</button>
                <button @click="viewMedicalCard(app.patient_id, `${app.last_name} ${app.first_name}`)" class="btn-action btn-info">Карта</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showCardModal" class="modal-overlay">
      <div class="modal-card modal-card--wide">
        <h2>Медицинская карта: {{ cardPatientName }}</h2>
        <div v-if="cardLoading" style="text-align: center;">Загрузка...</div>
        <div v-else-if="medicalCard">
          <div class="card-section">
            <h3>Анамнез</h3>
            <div class="field">
              <label>Аллергии</label>
              <textarea v-model="cardForm.allergies" rows="3" placeholder="Например: пенициллин, орехи" />
            </div>
            <div class="field">
              <label>Перенесённые заболевания</label>
              <textarea v-model="cardForm.pastIllnesses" rows="3" placeholder="Хронические и перенесённые болезни" />
            </div>
            <button
              type="button"
              class="btn-save-card"
              :disabled="cardSaving"
              @click="saveMedicalCard"
            >
              {{ cardSaving ? 'Сохранение...' : 'Сохранить анамнез' }}
            </button>
          </div>

          <div class="card-section">
            <MedicalVisitHistory :items="medicalHistory" :loading="cardLoading" />
          </div>
        </div>
        <div v-else style="color: #dc3545;">Не удалось загрузить карту.</div>
        <button type="button" class="btn-close-modal" @click="showCardModal = false">Закрыть</button>
      </div>
    </div>

    <div v-if="showRecordModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 100;">
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 600px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <h2>Лист записи</h2>

        <div style="margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #eee;">
          <MedicalVisitHistory
            :items="previousVisits"
            :loading="previousVisitsLoading"
            empty-text="Предыдущих листов приёма нет."
          />
        </div>
        
        <div style="margin-bottom: 12px;"><label>Жалобы</label><br /><textarea v-model="recordForm.complaint" required style="width: 100%; padding: 8px; min-height: 60px;"></textarea></div>
        <div style="margin-bottom: 12px;"><label>Предварительный диагноз</label><br /><textarea v-model="recordForm.preliminaryDiagnosis" required style="width: 100%; padding: 8px; min-height: 60px;"></textarea></div>
        <div style="margin-bottom: 12px;"><label>Лечение</label><br /><textarea v-model="recordForm.treatment" required style="width: 100%; padding: 8px; min-height: 60px;"></textarea></div>
        <div style="margin-bottom: 12px;"><label>Окончательный диагноз</label><br /><textarea v-model="recordForm.finalDiagnosis" required style="width: 100%; padding: 8px; min-height: 60px;"></textarea></div>
        
        <div style="margin-top: 20px; border-top: 2px solid #eee; padding-top: 16px;">
          <h3 style="margin: 0 0 12px 0; font-size: 16px;">Оказанные услуги</h3>
          
          <div style="margin-bottom: 16px;">
            <label style="display: block; margin-bottom: 4px; font-weight: 500;">Добавить услугу:</label>
            <div style="display: flex; gap: 8px;">
              <select 
                @change="addService(Number($event.target.value)); $event.target.value = ''" 
                style="flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 6px;"
              >
                <option value="">Выберите услугу...</option>
                <option v-for="svc in availableServices" :key="svc.id" :value="svc.id">
                  {{ svc.name }} — {{ Number(svc.current_price || 0).toLocaleString('ru-RU') }} ₽
                </option>
              </select>
            </div>
            <div v-if="servicesLoading" style="font-size: 12px; color: #666; margin-top: 4px;">Загрузка услуг...</div>
          </div>

          <div v-if="selectedServices.length > 0" style="background: #f8f9fa; padding: 12px; border-radius: 8px; margin-bottom: 12px;">
            <div v-for="item in selectedServices" :key="item.serviceId" 
                 style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #dee2e6;">
              <div style="flex: 1;">
                <div style="font-weight: 500;">{{ item.name }}</div>
                <div style="font-size: 13px; color: #666;">
                  {{ item.price.toLocaleString('ru-RU') }} ₽ × 
                  <input 
                    type="number" 
                    :value="item.quantity" 
                    @input="updateQuantity(item.serviceId, Number($event.target.value))"
                    min="1"
                    style="width: 50px; padding: 2px 4px; margin: 0 4px; border: 1px solid #ccc; border-radius: 4px;"
                  />
                  = <strong>{{ (item.price * item.quantity).toLocaleString('ru-RU') }} ₽</strong>
                </div>
              </div>
              <button @click="removeService(item.serviceId)" 
                      style="background: #dc3545; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px;">
                Удалить
              </button>
            </div>
            
            <div style="margin-top: 12px; padding-top: 8px; border-top: 2px solid #dee2e6; text-align: right; font-size: 18px; font-weight: bold; color: #28a745;">
              Итого: {{ totalAmount.toLocaleString('ru-RU') }} ₽
            </div>
          </div>
          <div v-else style="color: #666; font-style: italic; padding: 12px; background: #f8f9fa; border-radius: 8px;">
            Услуги не добавлены
          </div>
        </div>
        
        <div style="display: flex; gap: 8px; margin-top: 20px;">
          <button @click="saveServices" :disabled="recordLoading || selectedServices.length === 0" 
                  style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500;">
            {{ recordLoading ? 'Сохранение...' : 'Сохранить и завершить' }}
          </button>
          <button type="button" @click="showRecordModal = false" 
                  style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;">
            Отмена
          </button>
        </div>
      </div>
    </div>

    <div v-if="errorMessage" style="position: fixed; bottom: 20px; right: 20px; background: #dc3545; color: white; padding: 16px 24px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 12px; z-index: 2000; animation: slideIn 0.3s ease;">
      <span style="font-size: 14px; font-weight: 500;">{{ errorMessage }}</span>
      <button @click="errorMessage = ''" style="background: none; border: none; color: white; font-size: 18px; cursor: pointer; padding: 0; line-height: 1;">&times;</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

const auth = useAuthStore();
const router = useRouter();

const appointmentDates = ref<Array<{ date: string, count: number }>>([]);
const appointments = ref<any[]>([]);
const selectedDate = ref<string>('');
const datesLoading = ref(false);
const loading = ref(false);
const showCardModal = ref(false);
const cardLoading = ref(false);
const medicalCard = ref<any>(null);
const medicalHistory = ref<any[]>([]);
const previousVisits = ref<any[]>([]);
const previousVisitsLoading = ref(false);
const cardPatientName = ref('');
const cardPatientId = ref<number | null>(null);
const cardForm = ref({ allergies: '', pastIllnesses: '' });
const cardSaving = ref(false);
const showRecordModal = ref(false);
const recordLoading = ref(false);
const currentAppointment = ref<any>(null);
const recordForm = ref({ complaint: '', preliminaryDiagnosis: '', treatment: '', finalDiagnosis: '' });

const errorMessage = ref('');

const availableServices = ref<any[]>([]);
const selectedServices = ref<Array<{ serviceId: number; quantity: number; name: string; price: number }>>([]);
const servicesLoading = ref(false);

const statusLabels: Record<string, string> = { planned: 'Запланирован', in_progress: 'Идёт приём', completed: 'Завершён', cancelled: 'Отменён' };
const RU_WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const RU_WEEKDAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const RU_MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const RU_MONTHS_FULL = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

const showError = (msg: string) => {
  errorMessage.value = msg;
  setTimeout(() => {
    if (errorMessage.value === msg) errorMessage.value = '';
  }, 5000);
};

function extractYMD(dateInput: any) {
  if (!dateInput) return null;
  let y = 0, m = 0, d = 0;
  if (typeof dateInput === 'string') {
    const parts = dateInput.split('T')[0].split(' ')[0].split('-');
    y = parseInt(parts[0], 10); m = parseInt(parts[1], 10); d = parseInt(parts[2], 10);
  } else if (dateInput instanceof Date) {
    y = dateInput.getFullYear(); m = dateInput.getMonth() + 1; d = dateInput.getDate();
  }
  if (!y || !m || !d || isNaN(y) || isNaN(m) || isNaN(d)) return null;
  return { y, m, d, dow: getDayOfWeekSakamoto(y, m, d) };
}

function getDayOfWeekSakamoto(y: number, m: number, d: number): number {
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  if (m < 3) y -= 1;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[m - 1] + d) % 7;
}

function formatDateShort(dateStr: string) {
  const p = extractYMD(dateStr);
  return p ? `${RU_WEEKDAYS_SHORT[p.dow]}, ${p.d} ${RU_MONTHS_SHORT[p.m - 1]}` : 'Дата';
}

function formatDate(dateStr: string) {
  const p = extractYMD(dateStr);
  return p ? `${RU_WEEKDAYS_FULL[p.dow]}, ${p.d} ${RU_MONTHS_FULL[p.m - 1]}` : 'Не выбрана';
}

async function loadPreviousVisits(patientId: number) {
  previousVisitsLoading.value = true;
  try {
    const res = await $fetch<{ history: any[] }>(`/api/patients/${patientId}/medical-card`);
    previousVisits.value = res.history || [];
  } catch {
    previousVisits.value = [];
  } finally {
    previousVisitsLoading.value = false;
  }
}

onMounted(() => {
  if (!auth.user || auth.user.role !== 'doctor') router.push('/dashboard');
  loadAppointmentDates();
});

function handleRealtimeUpdate(event: Event) {
  const customEvent = event as CustomEvent<{ url?: string }>
  const targetUrl = customEvent.detail?.url || ''
  const shouldRefresh = [
    '/api/doctor/appointments',
    '/api/doctor/appointments-by-date',
    '/api/doctor/appointment-dates',
    '/api/reception/appointments',
    '/api/appointments'
  ].some((prefix) => targetUrl.startsWith(prefix))

  if (!shouldRefresh) return

  loadAppointmentDates()
  if (selectedDate.value) {
    loadAppointmentsForDate(selectedDate.value)
  }
}

onMounted(() => {
  window.addEventListener('clinic:data-mutated', handleRealtimeUpdate as EventListener)
})

onBeforeUnmount(() => {
  window.removeEventListener('clinic:data-mutated', handleRealtimeUpdate as EventListener)
})

async function loadAppointmentDates() {
  if (!auth.user?.id) return;
  datesLoading.value = true;
  try {
    const datesData = await $fetch('/api/doctor/appointment-dates', { query: { doctorId: auth.user.id } });
    appointmentDates.value = datesData;
    const today = extractYMD(new Date());
    const todayStr = today ? `${today.y}-${String(today.m).padStart(2,'0')}-${String(today.d).padStart(2,'0')}` : '';
    const todayItem = datesData.find((d: any) => d.date === todayStr);
    if (todayItem) selectDate(todayItem.date);
    else if (datesData.length > 0) selectDate(datesData[0].date);
  } catch (e) { console.error(e); } finally { datesLoading.value = false; }
}

function selectDate(date: string) { selectedDate.value = date; loadAppointmentsForDate(date); }

async function loadAppointmentsForDate(date: string) {
  if (!auth.user?.id) return;
  loading.value = true;
  try { appointments.value = await $fetch('/api/doctor/appointments-by-date', { query: { doctorId: auth.user.id, date } }); } 
  catch (e) { appointments.value = []; } finally { loading.value = false; }
}

async function startAppointment(id: number) {
  const today = extractYMD(new Date());
  if (!today) return;
  const todayStr = `${today.y}-${String(today.m).padStart(2,'0')}-${String(today.d).padStart(2,'0')}`;
  
  if (selectedDate.value !== todayStr) {
    showError('Начать приём можно только в день приёма!');
    return;
  }

  try {
    await $fetch(`/api/doctor/appointments/${id}/status`, { method: 'PATCH', body: { newStatus: 'in_progress', doctorId: auth.user.id } });
    if (selectedDate.value) loadAppointmentsForDate(selectedDate.value);
  } catch (e: any) { 
    showError(e.data?.message || 'Ошибка смены статуса приёма'); 
  }
}

async function loadAvailableServices() {
  if (!auth.user?.id) return;
  servicesLoading.value = true;
  try {
    availableServices.value = await $fetch('/api/services/filtered', {
      query: { doctorId: auth.user.id }
    });
  } catch (e) {
    console.error('Error loading services:', e);
    availableServices.value = [];
  } finally {
    servicesLoading.value = false;
  }
}

function addService(serviceId: number) {
  const service = availableServices.value.find(s => s.id === serviceId);
  if (!service) return;
  
  const exists = selectedServices.value.find(s => s.serviceId === serviceId);
  if (exists) {
    exists.quantity += 1;
  } else {
    selectedServices.value.push({
      serviceId: service.id,
      quantity: 1,
      name: service.name,
      price: Number(service.current_price || 0)
    });
  }
}

function removeService(serviceId: number) {
  selectedServices.value = selectedServices.value.filter(s => s.serviceId !== serviceId);
}

function updateQuantity(serviceId: number, quantity: number) {
  const item = selectedServices.value.find(s => s.serviceId === serviceId);
  if (item) {
    item.quantity = Math.max(1, quantity);
  }
}

const totalAmount = computed(() => {
  return selectedServices.value.reduce((sum, item) => sum + (item.price * item.quantity), 0);
});

async function saveServices() {
  if (!currentAppointment.value || selectedServices.value.length === 0) return;

  const { complaint, preliminaryDiagnosis, treatment, finalDiagnosis } = recordForm.value;
  if (!complaint.trim() || !preliminaryDiagnosis.trim() || !treatment.trim() || !finalDiagnosis.trim()) {
    showError('Заполните все поля листа записи');
    return;
  }

  recordLoading.value = true;
  try {
    await $fetch(`/api/appointments/${currentAppointment.value.id}/services`, {
      method: 'POST',
      body: {
        doctorId: auth.user.id,
        services: selectedServices.value.map(s => ({
          serviceId: s.serviceId,
          quantity: s.quantity
        }))
      }
    });

    await $fetch('/api/medical-records', {
      method: 'POST',
      body: {
        patientId: currentAppointment.value.patient_id,
        appointmentId: currentAppointment.value.id,
        complaint: complaint.trim(),
        preliminaryDiagnosis: preliminaryDiagnosis.trim(),
        treatment: treatment.trim(),
        finalDiagnosis: finalDiagnosis.trim()
      }
    });

    showRecordModal.value = false;
    selectedServices.value = [];
    previousVisits.value = [];

    if (showCardModal.value && cardPatientId.value === currentAppointment.value.patient_id) {
      try {
        const res = await $fetch<{ history: any[] }>(`/api/patients/${cardPatientId.value}/medical-card`);
        medicalHistory.value = res.history || [];
      } catch {
        /* карта уже открыта — историю обновим при следующем открытии */
      }
    }

    if (selectedDate.value) {
      await loadAppointmentsForDate(selectedDate.value);
      await loadAppointmentDates();
    }
  } catch (e: any) {
    console.error('Save error:', e);
    showError(e.data?.message || e.message || 'Ошибка сохранения приёма');
  } finally {
    recordLoading.value = false;
  }
}

async function openRecordModal(app: any) {
  currentAppointment.value = app;
  recordForm.value = { complaint: '', preliminaryDiagnosis: '', treatment: '', finalDiagnosis: '' };
  selectedServices.value = [];
  previousVisits.value = [];

  await Promise.all([
    loadAvailableServices(),
    loadPreviousVisits(app.patient_id)
  ]);
  
  try {
    const existing = await $fetch(`/api/appointments/${app.id}/services`);
    if (existing.items && existing.items.length > 0) {
      selectedServices.value = existing.items.map((item: any) => ({
        serviceId: item.service_id,
        quantity: item.quantity,
        name: item.service_name,
        price: Number(item.price_at_moment || 0)
      }));
    }
  } catch (e) {
    // Еще нет услуг
  }
  
  showRecordModal.value = true;
}

async function viewMedicalCard(patientId: number, name: string) {
  showCardModal.value = true;
  cardPatientName.value = name;
  cardPatientId.value = patientId;
  cardLoading.value = true;
  try {
    const res = await $fetch<{ card: any; history: any[]; patient?: any }>(
      `/api/patients/${patientId}/medical-card`
    );
    medicalCard.value = res.card;
    medicalHistory.value = res.history;
    cardForm.value = {
      allergies: res.card.allergies || '',
      pastIllnesses: res.card.past_illnesses || ''
    };
    if (res.patient) {
      const p = res.patient;
      cardPatientName.value = `${p.last_name} ${p.first_name} ${p.middle_name || ''}`.trim();
    }
  } catch (e: any) {
    medicalCard.value = null;
    showError(e.data?.message || 'Ошибка загрузки медицинской карты');
  } finally {
    cardLoading.value = false;
  }
}

async function saveMedicalCard() {
  if (!cardPatientId.value) return;
  cardSaving.value = true;
  try {
    const res = await $fetch<{ card: any }>(`/api/patients/${cardPatientId.value}/medical-card`, {
      method: 'PATCH',
      body: {
        allergies: cardForm.value.allergies,
        pastIllnesses: cardForm.value.pastIllnesses
      }
    });
    medicalCard.value = res.card;
  } catch (e: any) {
    showError(e.data?.message || 'Не удалось сохранить карту');
  } finally {
    cardSaving.value = false;
  }
}
</script>

<style scoped>
.date-btn { padding: 10px 12px; border: 1px solid #ddd; background: #f8f9fa; border-radius: 6px; cursor: pointer; text-align: left; font-size: 14px; transition: all 0.2s; display: flex; justify-content: space-between; align-items: center; }
.date-btn:hover { background: #e9ecef; }
.date-btn.active { background: #007bff; color: white; border-color: #0056b3; }
.date-btn.active span { color: rgba(255,255,255,0.8); }
.btn-action { padding: 6px 12px; border: none; border-radius: 6px; cursor: pointer; font-size: 13px; color: white; transition: 0.2s; }
.btn-primary { background: #007bff; } .btn-warning { background: #ffc107; color: #000; } .btn-info { background: #17a2b8; }
.badge { display: inline-block; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; margin-top: 6px; }
.badge-planned { background: #fff3cd; color: #856404; } .badge-in_progress { background: #cce5ff; color: #004085; } .badge-completed { background: #d4edda; color: #155724; }
textarea { min-height: 60px; resize: vertical; }

@keyframes slideIn {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  padding: 16px;
}

.modal-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  max-width: 600px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-card--wide {
  max-width: 720px;
}

.card-section {
  margin-bottom: 20px;
}

.card-section h3 {
  margin: 0 0 12px;
  font-size: 16px;
  border-bottom: 1px solid #eee;
  padding-bottom: 8px;
}

.field {
  margin-bottom: 12px;
}

.field label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 4px;
  color: #374151;
}

.field textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  box-sizing: border-box;
  font-family: inherit;
  resize: vertical;
}

.btn-save-card {
  padding: 8px 16px;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
}

.btn-save-card:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-close-modal {
  margin-top: 8px;
  padding: 8px 16px;
  background: #6c757d;
  color: white;
  border: none;
  border-radius: 6px;
  width: 100%;
  cursor: pointer;
}
</style>
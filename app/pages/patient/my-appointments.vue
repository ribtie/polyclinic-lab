<template>
  <div style="max-width: 900px; margin: 40px auto; font-family: sans-serif;">
    <h1>Мои записи</h1>

    <div v-if="loading" style="text-align: center; padding: 40px;">Загрузка...</div>
    <div v-else-if="appointments.length === 0" style="text-align: center; padding: 40px; color: #666;">
      У вас пока нет записей. 
      <NuxtLink to="/patient/new-appointment" style="color: #007bff; text-decoration: none;">Записаться</NuxtLink>
    </div>

    <div v-else style="display: flex; flex-direction: column; gap: 24px;">
      
      <!-- 🔮 БЛОК: Предстоящие записи -->
      <div v-if="futureAppointments.length > 0">
        <h2 style="border-bottom: 2px solid #007bff; padding-bottom: 8px;">Предстоящие приёмы</h2>
        <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 12px;">
          <div v-for="app in futureAppointments" :key="app.id" class="app-card">
            <div style="flex: 1;">
              <div class="row">
                <span class="label">Время:</span>
                <!-- 🔧 FIX: Используем app.time и app.date из SQL -->
                <span class="value">{{ app.time }} | {{ formatDate(app.date) }}</span>
              </div>
              <div class="row">
                <span class="label">Врач:</span>
                <span class="value">{{ app.doctor_last_name }} {{ app.doctor_first_name }} 
                  <span v-if="app.specialization" style="color: #666; font-size: 0.9em;">({{ app.specialization }})</span>
                </span>
              </div>
              <div class="row">
                <span class="label">Кабинет:</span>
                <span class="value">{{ app.room_name ? `${app.room_number} — ${app.room_name}` : 'Кабинет не назначен' }}</span>
              </div>
              <div class="row">
                <span class="label">Причина:</span>
                <span class="value">{{ app.reason || 'Без причины' }}</span>
              </div>
              <span :class="['badge', `badge-${app.status}`]">{{ statusLabels[app.status] }}</span>
            </div>
            
            <!-- Кнопка отмены: только если planned -->
            <div v-if="app.status === 'planned'" style="display: flex; align-items: flex-end;">
              <button @click="cancelAppointment(app.id)" class="btn-cancel">Отменить</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 📜 БЛОК: История -->
      <div v-if="pastAppointments.length > 0">
        <h2 style="border-bottom: 2px solid #6c757d; padding-bottom: 8px; color: #666;">История посещений</h2>
        <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 12px; opacity: 0.7;">
          <div v-for="app in pastAppointments" :key="app.id" class="app-card" style="background: #f8f9fa;">
            <div style="flex: 1;">
              <div class="row">
                <span class="label">Время:</span>
                <!-- 🔧 FIX: Используем app.time и app.date из SQL -->
                <span class="value">{{ app.time }} | {{ formatDate(app.date) }}</span>
              </div>
              <div class="row">
                <span class="label">Врач:</span>
                <span class="value">{{ app.doctor_last_name }} {{ app.doctor_first_name }}</span>
              </div>
              <span :class="['badge', `badge-${app.status}`]">{{ statusLabels[app.status] }}</span>
            </div>
            <!-- 🔧 Кнопка просмотра договора (только для completed с договором) -->
            <div style="display: flex; align-items: flex-end; margin-left: 12px;">
              <button v-if="app.status === 'completed' && app.has_contract" 
                      @click="viewContract(app.id)" 
                      class="btn-contract">
                Договор
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- 🔧 НОВОЕ: Модальное окно просмотра договора -->
    <div v-if="showContractModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;">
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 800px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Договор № {{ contractData?.contract?.contract_number }}</h3>
          <button @click="closeContractModal" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
        </div>
        
        <div v-if="contractLoading" style="text-align: center; padding: 40px;">Загрузка...</div>
        
        <div v-else-if="contractData" style="font-size: 14px; line-height: 1.6;">
          <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #333;">
            <h2 style="margin: 0 0 8px 0;">ДОГОВОР № {{ contractData.contract.contract_number }}</h2>
            <div style="color: #666;">оказания медицинских услуг</div>
            <div style="margin-top: 8px;"><strong>Дата:</strong> {{ formatDate(contractData.contract.date) }}</div>
          </div>
          
          <div style="margin-bottom: 20px;">
            <p><strong>Исполнитель:</strong> {{ contractData.contract.doctor_last }} {{ contractData.contract.doctor_first }}<br/>
            <span style="color: #666;">{{ contractData.contract.doctor_position || 'Врач' }} | {{ contractData.contract.doctor_phone || '—' }}</span></p>
            
            <p><strong>Заказчик (Пациент):</strong> {{ contractData.contract.patient_last }} {{ contractData.contract.patient_first }}<br/>
            <span style="color: #666;">{{ contractData.contract.passport || '—' }} | {{ contractData.contract.phone || '—' }}</span></p>
          </div>
          
          <div style="margin-bottom: 20px;">
            <h4 style="margin: 0 0 8px 0;">Оказанные услуги:</h4>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <thead>
                <tr style="background: #f8f9fa;">
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Услуга</th>
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: center;">Кол-во</th>
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: right;">Цена</th>
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: right;">Сумма</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="svc in contractData.services" :key="svc.service_name">
                  <td style="padding: 8px; border: 1px solid #ddd;">{{ svc.service_name }}</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">{{ svc.quantity }}</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">{{ Number(svc.price_at_moment).toLocaleString('ru-RU') }} ₽</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right; font-weight: 500;">{{ Number(svc.total).toLocaleString('ru-RU') }} ₽</td>
                </tr>
              </tbody>
              <tfoot>
                <tr style="background: #e9ecef; font-weight: bold;">
                  <td colspan="3" style="padding: 8px; border: 1px solid #ddd; text-align: right;">Итого:</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right; color: #28a745;">{{ Number(contractData.totalPrice).toLocaleString('ru-RU') }} ₽</td>
                </tr>
              </tfoot>
            </table>
          </div>
          
          <div style="margin-top: 40px; display: flex; justify-content: space-between;">
            <div style="width: 45%;">
              <div style="border-top: 1px solid #333; padding-top: 4px;">Исполнитель</div>
              <div style="font-size: 12px; color: #666; margin-top: 20px;">_________________ / {{ contractData.contract.doctor_last }} {{ contractData.contract.doctor_first[0] }}.</div>
            </div>
            <div style="width: 45%;">
              <div style="border-top: 1px solid #333; padding-top: 4px;">Заказчик</div>
              <div style="font-size: 12px; color: #666; margin-top: 20px;">_________________ / {{ contractData.contract.patient_last }} {{ contractData.contract.patient_first[0] }}.</div>
            </div>
          </div>
        </div>
        
        <div style="display: flex; gap: 8px; margin-top: 24px;">
          <button @click="printContract" style="flex: 1; padding: 10px; background: #007bff; color: white; border: none; border-radius: 6px; cursor: pointer;">Печать</button>
          <button @click="closeContractModal" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;">Закрыть</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const auth = useAuthStore();
const { showToast } = useAppToast();
const { confirm } = useAppConfirm();
const router = useRouter();

const appointments = ref<any[]>([]);
const loading = ref(false);

const showContractModal = ref(false);
const contractLoading = ref(false);
const contractData = ref<any>(null);

const statusLabels: Record<string, string> = {
  planned: 'Запланирован',
  in_progress: 'Идёт приём',
  completed: 'Завершён',
  cancelled: 'Отменён'
};

const RU_MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

// 🔧 Упрощённое форматирование: date уже в формате "YYYY-MM-DD" из SQL
function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (isNaN(d) || isNaN(m) || isNaN(y)) return dateStr;
  return `${d} ${RU_MONTHS[m - 1]} ${y}`;
}

// 🔧 Время уже в формате "HH:mm" из SQL — возвращаем как есть
function formatTime(timeStr: string) {
  return timeStr || '';
}

onMounted(() => {
  if (!auth.user || auth.user.role !== 'patient') router.push('/dashboard');
  fetchAppointments();
});

async function fetchAppointments() {
  if (!auth.user?.id) return;
  loading.value = true;
  try {
    const res = await $fetch('/api/patient/appointments', { query: { patientId: auth.user.id } });
    
    // Проверяем наличие договора для каждого завершённого приёма
    const appointmentsWithContract = await Promise.all(res.map(async (app: any) => {
      if (app.status === 'completed') {
        try {
          await $fetch(`/api/patient/appointments/${app.id}/contract`, { 
            query: { patientId: auth.user.id } 
          });
          return { ...app, has_contract: true };
        } catch {
          return { ...app, has_contract: false };
        }
      }
      return { ...app, has_contract: false };
    }));
    
    appointments.value = appointmentsWithContract;
  } catch (e) { console.error(e); } finally { loading.value = false; }
}

async function viewContract(appointmentId: number) {
  if (!auth.user?.id) return;
  
  contractLoading.value = true;
  showContractModal.value = true;
  try {
    contractData.value = await $fetch(`/api/patient/appointments/${appointmentId}/contract`, {
      query: { patientId: auth.user.id }
    });
  } catch (e: any) {
    showToast(e.data?.message || 'Ошибка загрузки договора', 'error');
    closeContractModal();
  } finally {
    contractLoading.value = false;
  }
}

function closeContractModal() {
  showContractModal.value = false;
  contractData.value = null;
}

function printContract() {
  window.print();
}

// 🔧 FIX: Используем app.date для сравнения (строка "YYYY-MM-DD")
const futureAppointments = computed(() => {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  return appointments.value.filter(a => a.date >= todayStr).sort((a, b) => {
    // Сортировка по времени внутри дня
    return a.time.localeCompare(b.time);
  });
});

const pastAppointments = computed(() => {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  return appointments.value.filter(a => a.date < todayStr).sort((a, b) => {
    return b.date.localeCompare(a.date) || b.time.localeCompare(a.time);
  });
});

async function cancelAppointment(id: number) {
  const confirmed = await confirm('Вы уверены, что хотите отменить запись?');
  if (!confirmed) return;
  
  try {
    await $fetch(`/api/patient/appointments/${id}/cancel`, {
      method: 'POST',
      body: { patientId: auth.user.id }
    });
    await fetchAppointments();
  } catch (e: any) {
    showToast(e.data?.message || 'Не удалось отменить запись', 'error');
  }
}
</script>

<style scoped>
.app-card {
  background: white; padding: 16px; border-radius: 10px; border: 1px solid #eee; box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: flex-start;
}
.row { display: flex; align-items: baseline; margin-bottom: 6px; }
.label { margin-right: 8px; font-size: 14px; color: #666; }
.value { font-size: 15px; color: #333; font-weight: 500; }
.badge { display: inline-block; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; margin-top: 4px; }
.badge-planned { background: #fff3cd; color: #856404; }
.badge-in_progress { background: #cce5ff; color: #004085; }
.badge-completed { background: #d4edda; color: #155724; }
.badge-cancelled { background: #f8d7da; color: #721c24; text-decoration: line-through; }
.btn-cancel {
  padding: 6px 12px; background: #fff; color: #dc3545; border: 1px solid #dc3545; border-radius: 6px; cursor: pointer; font-size: 13px; transition: 0.2s;
}
.btn-cancel:hover { background: #dc3545; color: white; }
.btn-contract {
  padding: 6px 12px; background: #6f42c1; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 13px; transition: 0.2s;
}
.btn-contract:hover { background: #5a32a3; }

@media print {
  body * { visibility: hidden; }
  [v-if="showContractModal"] *, [v-if="showContractModal"] *::before, [v-if="showContractModal"] *::after {
    visibility: visible;
  }
  [v-if="showContractModal"] {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    background: white !important;
  }
}
</style>
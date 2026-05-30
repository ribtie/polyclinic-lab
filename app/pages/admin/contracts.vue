<template>
  <div class="admin-page">
    <h1>Все договоры</h1>

    <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #ddd;">
      <div v-if="contractsLoading" style="text-align: center; padding: 20px;">Загрузка...</div>
      <div v-else-if="allContracts.length === 0" style="text-align: center; padding: 20px; color: #666;">Договоры не найдены</div>
      <div v-else style="display: flex; flex-direction: column; gap: 10px;">
        <div
          v-for="contract in allContracts"
          :key="contract.id"
          style="background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;"
        >
          <div>
            <div style="font-weight: bold;">Договор № {{ contract.contract_number }}</div>
            <div style="font-size: 14px; color: #666;">
              {{ formatDate(contract.date) }} |
              Пациент: {{ contract.patient_last }} {{ contract.patient_first }} |
              Врач: {{ contract.doctor_last }} {{ contract.doctor_first }}
            </div>
            <div style="font-size: 13px; color: #28a745; font-weight: 500; margin-top: 4px;">
              Сумма: {{ Number(contract.total_amount).toLocaleString('ru-RU') }} ₽
            </div>
          </div>
          <button
            type="button"
            style="padding: 6px 12px; background: #6f42c1; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;"
            @click="viewContract(contract.id)"
          >
            Просмотр
          </button>
        </div>
      </div>
    </div>

    <!-- Просмотр договора -->
    <div
      v-if="showContractModal"
      style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;"
    >
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 800px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Договор № {{ contractData?.contract?.contract_number }}</h3>
          <button type="button" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;" @click="closeContractModal">&times;</button>
        </div>

        <div v-if="contractLoading" style="text-align: center; padding: 40px;">Загрузка...</div>

        <div v-else-if="contractData" style="font-size: 14px; line-height: 1.6;">
          <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #333;">
            <h2 style="margin: 0 0 8px 0;">ДОГОВОР № {{ contractData.contract.contract_number }}</h2>
            <div style="color: #666;">оказания медицинских услуг</div>
            <div style="margin-top: 8px;"><strong>Дата:</strong> {{ formatDate(contractData.contract.date) }}</div>
          </div>

          <div style="margin-bottom: 20px;">
            <p>
              <strong>Исполнитель:</strong> {{ contractData.contract.doctor_last }} {{ contractData.contract.doctor_first }}<br>
              <span style="color: #666;">{{ contractData.contract.doctor_position || 'Врач' }} | {{ contractData.contract.doctor_phone || '—' }}</span>
            </p>
            <p>
              <strong>Заказчик (Пациент):</strong> {{ contractData.contract.patient_last }} {{ contractData.contract.patient_first }}<br>
              <span style="color: #666;">{{ contractData.contract.passport || '—' }} | {{ contractData.contract.phone || '—' }}</span>
            </p>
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
              <div style="font-size: 12px; color: #666; margin-top: 20px;">{{ contractData.contract.doctor_last }} {{ contractData.contract.doctor_first?.[0] }}.</div>
            </div>
            <div style="width: 45%;">
              <div style="border-top: 1px solid #333; padding-top: 4px;">Заказчик</div>
              <div style="font-size: 12px; color: #666; margin-top: 20px;">{{ contractData.contract.patient_last }} {{ contractData.contract.patient_first?.[0] }}.</div>
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 24px;">
          <button type="button" style="flex: 1; padding: 10px; background: #007bff; color: white; border: none; border-radius: 6px; cursor: pointer;" @click="printContract">Печать</button>
          <button type="button" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;" @click="closeContractModal">Закрыть</button>
        </div>
      </div>
    </div>

    <AdminErrorToast :message="errorMessage" @close="errorMessage = ''" />
  </div>
</template>

<script setup>
const { formatDate } = useAdminFormat()
const { errorMessage, showError } = useAdminError()

const allContracts = ref([])
const contractsLoading = ref(false)
const showContractModal = ref(false)
const contractLoading = ref(false)
const contractData = ref(null)

const fetchAllContracts = async () => {
  contractsLoading.value = true
  try {
    allContracts.value = await $fetch('/api/admin/contracts')
  } catch (err) {
    console.error(err)
    allContracts.value = []
    showError('Не удалось загрузить договоры')
  } finally {
    contractsLoading.value = false
  }
}

const viewContract = async (contractId) => {
  contractLoading.value = true
  showContractModal.value = true
  contractData.value = null
  try {
    contractData.value = await $fetch(`/api/reception/contracts/${contractId}`)
  } catch (err) {
    console.error(err)
    showError(err?.data?.message || 'Ошибка загрузки договора')
    closeContractModal()
  } finally {
    contractLoading.value = false
  }
}

const closeContractModal = () => {
  showContractModal.value = false
  contractData.value = null
}

const printContract = () => {
  const contractId = contractData.value?.contract?.id
  if (!contractId) return
  window.open(`/api/reception/contracts/print/${contractId}`, '_blank')
}

onMounted(() => {
  fetchAllContracts()
})
</script>

<style scoped>
.admin-page {
  max-width: 1200px;
  margin: 40px auto;
  font-family: sans-serif;
  padding: 0 16px;
}
</style>

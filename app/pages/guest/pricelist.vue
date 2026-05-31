<template>
  <div class="pricelist-page">
    <h1 class="title">Прейскурант услуг</h1>
    <p class="subtitle">Актуальные цены на медицинские услуги клиники</p>

    <div v-if="pending" class="state">Загрузка...</div>
    <div v-else-if="errorText" class="state state-error">{{ errorText }}</div>
    <div v-else-if="!services.length" class="state">Список услуг пока пуст.</div>

    <div v-else class="table-wrap">
      <table class="pricelist-table">
        <thead>
          <tr>
            <th>№</th>
            <th>Наименование услуги</th>
            <th class="price-col">Цена</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(service, index) in services" :key="service.id">
            <td class="num-col">{{ index + 1 }}</td>
            <td>{{ service.name }}</td>
            <td class="price-col">{{ formatPrice(service.current_price) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="note">* Цены указаны в рублях. Окончательная стоимость может зависеть от объёма оказанных услуг.</p>
  </div>
</template>

<script setup lang="ts">
type ServiceRow = {
  id: number
  name: string
  current_price: number | string
}

const { data, pending, error } = await useFetch<ServiceRow[]>('/api/services')

const services = computed(() => (Array.isArray(data.value) ? data.value : []))

const errorText = computed(() => {
  if (!error.value) return ''
  return 'Не удалось загрузить прейскурант'
})

function formatPrice(value: number | string) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '—'
  return `${num.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₽`
}
</script>

<style scoped>
.pricelist-page {
  max-width: 900px;
  margin: 40px auto;
  padding: 0 16px;
  font-family: Inter, "Segoe UI", Roboto, Arial, sans-serif;
}

.title {
  margin: 0 0 8px;
  font-size: 28px;
  color: #111827;
}

.subtitle {
  margin: 0 0 24px;
  color: #6b7280;
}

.state {
  text-align: center;
  padding: 32px 16px;
  color: #6b7280;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
}

.state-error {
  color: #b91c1c;
  background: #fef2f2;
  border-color: #fecaca;
}

.table-wrap {
  overflow-x: auto;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.pricelist-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 480px;
}

.pricelist-table th,
.pricelist-table td {
  padding: 14px 16px;
  text-align: left;
  border-bottom: 1px solid #f3f4f6;
}

.pricelist-table th {
  background: #f9fafb;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.pricelist-table tbody tr:last-child td {
  border-bottom: none;
}

.pricelist-table tbody tr:hover {
  background: #f9fafb;
}

.num-col {
  width: 56px;
  color: #6b7280;
}

.price-col {
  width: 140px;
  text-align: right;
  font-weight: 600;
  color: #1d4ed8;
  white-space: nowrap;
}

.pricelist-table th.price-col {
  text-align: right;
}

.note {
  margin-top: 16px;
  font-size: 13px;
  color: #9ca3af;
}
</style>

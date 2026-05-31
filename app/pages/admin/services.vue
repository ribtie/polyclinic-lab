<template>
  <div class="admin-page">
    <h1>Услуги</h1>

    <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #ddd;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; gap: 12px; flex-wrap: wrap;">
        <h3 style="margin: 0;">Справочник услуг</h3>
        <button
          type="button"
          style="padding: 10px 16px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer;"
          @click="openCreateServiceModal"
        >
          Добавить услугу
        </button>
      </div>

      <div v-if="servicesLoading" style="text-align: center; padding: 20px;">Загрузка...</div>
      <div v-else-if="services.length === 0" style="text-align: center; padding: 20px; color: #666;">Услуги не найдены</div>
      <div v-else style="display: flex; flex-direction: column; gap: 10px;">
        <div
          v-for="svc in services"
          :key="svc.id"
          style="background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;"
        >
          <div>
            <div style="font-weight: bold;">{{ svc.name }}</div>
            <div style="font-size: 14px; color: #666;">Цена: {{ Number(svc.current_price).toLocaleString('ru-RU') }} ₽</div>
          </div>
          <div style="display: flex; gap: 8px;">
            <button
              type="button"
              style="padding: 6px 12px; background: #ffc107; color: #000; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;"
              @click="openEditServiceModal(svc)"
            >
              Изменить
            </button>
            <button
              type="button"
              style="padding: 6px 12px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;"
              @click="deleteService(svc)"
            >
              Удалить
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Создание услуги -->
    <div
      v-if="showCreateServiceModal"
      style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;"
    >
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 500px; width: 90%;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Новая услуга</h3>
          <button type="button" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;" @click="closeCreateServiceModal">&times;</button>
        </div>

        <div style="display: grid; gap: 12px;">
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Название *</label>
            <input v-model="createForm.name" type="text" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Цена (₽) *</label>
            <input v-model.number="createForm.price" type="number" min="0" step="0.01" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 24px;">
          <button
            type="button"
            :disabled="serviceSaving"
            style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer;"
            @click="createService"
          >
            {{ serviceSaving ? 'Сохранение...' : 'Создать' }}
          </button>
          <button
            type="button"
            style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;"
            @click="closeCreateServiceModal"
          >
            Отмена
          </button>
        </div>
      </div>
    </div>

    <!-- Редактирование услуги -->
    <div
      v-if="showEditServiceModal"
      style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;"
    >
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 500px; width: 90%;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Редактирование услуги</h3>
          <button type="button" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;" @click="closeEditServiceModal">&times;</button>
        </div>

        <div style="display: grid; gap: 12px;">
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Название *</label>
            <input v-model="editForm.name" type="text" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Цена (₽) *</label>
            <input v-model.number="editForm.price" type="number" min="0" step="0.01" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 24px;">
          <button
            type="button"
            :disabled="serviceSaving"
            style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer;"
            @click="updateService"
          >
            {{ serviceSaving ? 'Сохранение...' : 'Сохранить' }}
          </button>
          <button
            type="button"
            style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;"
            @click="closeEditServiceModal"
          >
            Отмена
          </button>
        </div>
      </div>
    </div>

    <AdminErrorToast :message="errorMessage" @close="errorMessage = ''" />
  </div>
</template>

<script setup>
const { errorMessage, showError } = useAdminError()
const { confirm } = useAppConfirm()

const services = ref([])
const servicesLoading = ref(false)
const showCreateServiceModal = ref(false)
const showEditServiceModal = ref(false)
const serviceSaving = ref(false)
const editingServiceId = ref(null)

const createForm = ref({ name: '', price: 0 })
const editForm = ref({ name: '', price: 0 })

const fetchServices = async () => {
  servicesLoading.value = true
  try {
    services.value = await $fetch('/api/services')
  } catch (err) {
    console.error(err)
    services.value = []
    showError('Не удалось загрузить услуги')
  } finally {
    servicesLoading.value = false
  }
}

const openCreateServiceModal = () => {
  createForm.value = { name: '', price: 0 }
  showCreateServiceModal.value = true
}

const closeCreateServiceModal = () => {
  showCreateServiceModal.value = false
}

const openEditServiceModal = (svc) => {
  editingServiceId.value = svc.id
  editForm.value = {
    name: svc.name || '',
    price: Number(svc.current_price) || 0
  }
  showEditServiceModal.value = true
}

const closeEditServiceModal = () => {
  showEditServiceModal.value = false
  editingServiceId.value = null
}

const createService = async () => {
  if (!createForm.value.name || createForm.value.price === '' || createForm.value.price == null) {
    showError('Заполните название и цену')
    return
  }

  serviceSaving.value = true
  try {
    await $fetch('/api/admin/services/create', {
      method: 'POST',
      body: { name: createForm.value.name, price: createForm.value.price }
    })
    closeCreateServiceModal()
    await fetchServices()
  } catch (err) {
    console.error(err)
    showError(err?.data?.message || 'Не удалось создать услугу')
  } finally {
    serviceSaving.value = false
  }
}

const updateService = async () => {
  if (!editingServiceId.value) return
  if (!editForm.value.name || editForm.value.price === '' || editForm.value.price == null) {
    showError('Заполните название и цену')
    return
  }

  serviceSaving.value = true
  try {
    await $fetch(`/api/admin/services/update/${editingServiceId.value}`, {
      method: 'PUT',
      body: { name: editForm.value.name, price: editForm.value.price }
    })
    closeEditServiceModal()
    await fetchServices()
  } catch (err) {
    console.error(err)
    showError(err?.data?.message || 'Не удалось обновить услугу')
  } finally {
    serviceSaving.value = false
  }
}

const deleteService = async (svc) => {
  const confirmed = await confirm(`Удалить услугу «${svc.name}»?`)
  if (!confirmed) return

  try {
    await $fetch(`/api/admin/services/delete/${svc.id}`, { method: 'DELETE' })
    await fetchServices()
  } catch (err) {
    console.error(err)
    showError(err?.data?.message || 'Не удалось удалить услугу')
  }
}

onMounted(() => {
  fetchServices()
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

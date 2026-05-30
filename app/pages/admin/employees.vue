<template>
  <div class="admin-page">
    <h1>Сотрудники</h1>

    <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #ddd;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; gap: 12px; flex-wrap: wrap;">
        <input
          v-model="employeeSearch"
          placeholder="Поиск по ФИО или телефону..."
          style="flex: 1; min-width: 200px; padding: 10px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
          @input="onSearchInput"
        />
        <button
          type="button"
          style="padding: 10px 16px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer; white-space: nowrap;"
          @click="openCreateEmployeeModal"
        >
          Добавить сотрудника
        </button>
      </div>

      <div v-if="employeesLoading" style="text-align: center; padding: 20px;">Загрузка...</div>
      <div v-else-if="employees.length === 0" style="text-align: center; padding: 20px; color: #666;">Сотрудники не найдены</div>
      <div v-else style="display: flex; flex-direction: column; gap: 10px;">
        <div
          v-for="emp in employees"
          :key="emp.id"
          style="background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;"
        >
          <div>
            <div style="font-weight: bold;">{{ emp.last_name }} {{ emp.first_name }} {{ emp.middle_name || '' }}</div>
            <div style="font-size: 14px; color: #666;">{{ emp.position_title || 'Без должности' }} | {{ roleLabels[emp.role] || emp.role }} | Телефон: {{ emp.phone || '—' }}</div>
            <div style="font-size: 12px; color: #888;">Email: {{ emp.email || '—' }}</div>
          </div>
          <button
            type="button"
            style="padding: 6px 12px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;"
            @click="openEditEmployeeModal(emp)"
          >
            Изменить
          </button>
        </div>
      </div>
    </div>

    <!-- Создание сотрудника -->
    <div
      v-if="showCreateEmployeeModal"
      style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;"
    >
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 600px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Новый сотрудник</h3>
          <button type="button" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;" @click="closeCreateEmployeeModal">&times;</button>
        </div>

        <div style="display: grid; gap: 12px;">
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Фамилия *</label>
            <input v-model="createForm.lastName" type="text" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Имя *</label>
            <input v-model="createForm.firstName" type="text" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Отчество</label>
            <input v-model="createForm.middleName" type="text" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Телефон *</label>
            <input
              :value="createForm.phone"
              type="tel"
              style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
              @input="createForm.phone = validatePhone(($event.target).value)"
            />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Email *</label>
            <input v-model="createForm.email" type="email" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Должность</label>
            <select v-model="createForm.positionId" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;">
              <option :value="null">Не указана</option>
              <option v-for="pos in positions" :key="pos.id" :value="pos.id">{{ pos.title }}</option>
            </select>
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Роль *</label>
            <select v-model="createForm.role" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;">
              <option value="doctor">Врач</option>
              <option value="receptionist">Регистратор</option>
              <option value="admin">Администратор</option>
            </select>
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Пароль *</label>
            <input v-model="createForm.password" type="password" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 24px;">
          <button
            type="button"
            :disabled="createSaving"
            style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer;"
            @click="createEmployee"
          >
            {{ createSaving ? 'Сохранение...' : 'Создать' }}
          </button>
          <button
            type="button"
            style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;"
            @click="closeCreateEmployeeModal"
          >
            Отмена
          </button>
        </div>
      </div>
    </div>

    <!-- Редактирование сотрудника -->
    <div
      v-if="showEditEmployeeModal"
      style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000;"
    >
      <div style="background: white; padding: 24px; border-radius: 12px; max-width: 600px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0;">Редактирование сотрудника</h3>
          <button type="button" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;" @click="closeEditEmployeeModal">&times;</button>
        </div>

        <div style="display: grid; gap: 12px;">
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Фамилия *</label>
            <input v-model="editForm.lastName" type="text" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Имя *</label>
            <input v-model="editForm.firstName" type="text" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Отчество</label>
            <input v-model="editForm.middleName" type="text" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Телефон *</label>
            <input
              :value="editForm.phone"
              type="tel"
              style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
              @input="editForm.phone = validatePhone(($event.target).value)"
            />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Email *</label>
            <input v-model="editForm.email" type="email" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Должность</label>
            <select v-model="editForm.positionId" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;">
              <option :value="null">Не указана</option>
              <option v-for="pos in positions" :key="pos.id" :value="pos.id">{{ pos.title }}</option>
            </select>
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Роль *</label>
            <select v-model="editForm.role" style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;">
              <option value="doctor">Врач</option>
              <option value="receptionist">Регистратор</option>
              <option value="admin">Администратор</option>
            </select>
          </div>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 24px;">
          <button
            type="button"
            :disabled="editSaving"
            style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 6px; cursor: pointer;"
            @click="updateEmployee"
          >
            {{ editSaving ? 'Сохранение...' : 'Сохранить' }}
          </button>
          <button
            type="button"
            style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;"
            @click="closeEditEmployeeModal"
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
const { validatePhone } = useAdminFormat()
const { errorMessage, showError } = useAdminError()

const roleLabels = {
  doctor: 'Врач',
  receptionist: 'Регистратор',
  reception: 'Регистратура',
  admin: 'Администратор'
}

const employees = ref([])
const positions = ref([])
const employeesLoading = ref(false)
const employeeSearch = ref('')
const showCreateEmployeeModal = ref(false)
const showEditEmployeeModal = ref(false)
const createSaving = ref(false)
const editSaving = ref(false)
const editingEmployeeId = ref(null)

const emptyEmployeeForm = () => ({
  lastName: '',
  firstName: '',
  middleName: '',
  phone: '',
  email: '',
  positionId: null,
  role: 'doctor',
  password: ''
})

const createForm = ref(emptyEmployeeForm())
const editForm = ref(emptyEmployeeForm())

let searchTimer = null

const onSearchInput = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    fetchEmployees()
  }, 300)
}

const fetchEmployees = async () => {
  employeesLoading.value = true
  try {
    const query = {}
    if (employeeSearch.value.trim()) {
      query.search = employeeSearch.value.trim()
    }
    employees.value = await $fetch('/api/admin/employees', { query })
  } catch (err) {
    console.error(err)
    employees.value = []
    showError('Не удалось загрузить список сотрудников')
  } finally {
    employeesLoading.value = false
  }
}

const fetchPositions = async () => {
  try {
    positions.value = await $fetch('/api/reception/positions')
  } catch (err) {
    console.error(err)
    positions.value = []
    showError('Не удалось загрузить должности')
  }
}

const openCreateEmployeeModal = () => {
  createForm.value = emptyEmployeeForm()
  showCreateEmployeeModal.value = true
}

const closeCreateEmployeeModal = () => {
  showCreateEmployeeModal.value = false
}

const openEditEmployeeModal = (emp) => {
  editingEmployeeId.value = emp.id
  editForm.value = {
    lastName: emp.last_name || '',
    firstName: emp.first_name || '',
    middleName: emp.middle_name || '',
    phone: emp.phone || '',
    email: emp.email || '',
    positionId: emp.position_id ?? null,
    role: emp.role || 'doctor',
    password: ''
  }
  showEditEmployeeModal.value = true
}

const closeEditEmployeeModal = () => {
  showEditEmployeeModal.value = false
  editingEmployeeId.value = null
}

const createEmployee = async () => {
  if (!createForm.value.lastName || !createForm.value.firstName || !createForm.value.phone || !createForm.value.email || !createForm.value.password) {
    showError('Заполните обязательные поля')
    return
  }

  createSaving.value = true
  try {
    await $fetch('/api/admin/employees/create', {
      method: 'POST',
      body: { ...createForm.value }
    })
    closeCreateEmployeeModal()
    await fetchEmployees()
  } catch (err) {
    console.error(err)
    showError(err?.data?.message || 'Не удалось создать сотрудника')
  } finally {
    createSaving.value = false
  }
}

const updateEmployee = async () => {
  if (!editingEmployeeId.value) return
  if (!editForm.value.lastName || !editForm.value.firstName || !editForm.value.phone || !editForm.value.email) {
    showError('Заполните обязательные поля')
    return
  }

  editSaving.value = true
  try {
    const { password, ...body } = editForm.value
    await $fetch(`/api/admin/employees/update/${editingEmployeeId.value}`, {
      method: 'PUT',
      body
    })
    closeEditEmployeeModal()
    await fetchEmployees()
  } catch (err) {
    console.error(err)
    showError(err?.data?.message || 'Не удалось обновить сотрудника')
  } finally {
    editSaving.value = false
  }
}

onMounted(() => {
  fetchEmployees()
  fetchPositions()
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

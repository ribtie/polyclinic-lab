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
      <div v-else-if="!employees || employees.length === 0" style="text-align: center; padding: 20px; color: #666;">Сотрудники не найдены</div>
      <div v-else style="display: flex; flex-direction: column; gap: 10px;">
        <div
          v-for="emp in employees"
          :key="emp.id"
          style="background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;"
        >
          <div>
            <div style="font-weight: bold;">{{ emp.last_name }} {{ emp.first_name }} {{ emp.middle_name || '' }}</div>
            <div style="font-size: 14px; color: #666;">{{ emp.position_title || 'Без должности' }} | {{ roleLabels[emp.role] || emp.role }} | Телефон: {{ emp.phone || '—' }}</div>
            <div style="font-size: 12px; color: #888;">Email: {{ emp.email || '—' }} | Паспорт: {{ formatPassportDisplay(emp.passport) }}</div>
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
              v-model="createForm.phone"
              type="tel"
              inputmode="numeric"
              placeholder="89991234567"
              maxlength="11"
              style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
              :style="asyncErrors.phone ? 'border-color: #dc3545;' : ''"
              @input="onPhoneInput('create')"
            />
            <span v-if="asyncErrors.phone" style="color: #dc3545; font-size: 12px; margin-top: 2px; display: block;">{{ asyncErrors.phone }}</span>
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Email *</label>
            <input
              v-model="createForm.email"
              type="email"
              style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
              :style="asyncErrors.email ? 'border-color: #dc3545;' : ''"
              @input="validateFieldUniqueness('email', createForm.email)"
            />
            <span v-if="asyncErrors.email" style="color: #dc3545; font-size: 12px; margin-top: 2px; display: block;">{{ asyncErrors.email }}</span>
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Паспорт *</label>
            <input
              :value="createForm.passport"
              type="text"
              inputmode="numeric"
              placeholder="1111 111111"
              maxlength="12"
              style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
              :style="asyncErrors.passport ? 'border-color: #dc3545;' : ''"
              @input="onPassportInput('create', $event)"
            />
            <span v-if="asyncErrors.passport" style="color: #dc3545; font-size: 12px; margin-top: 2px; display: block;">{{ asyncErrors.passport }}</span>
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
              v-model="editForm.phone"
              type="tel"
              inputmode="numeric"
              placeholder="89991234567"
              maxlength="11"
              style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
              :style="asyncErrors.phone ? 'border-color: #dc3545;' : ''"
              @input="onPhoneInput('edit')"
            />
            <span v-if="asyncErrors.phone" style="color: #dc3545; font-size: 12px; margin-top: 2px; display: block;">{{ asyncErrors.phone }}</span>
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Email *</label>
            <input
              v-model="editForm.email"
              type="email"
              style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
              :style="asyncErrors.email ? 'border-color: #dc3545;' : ''"
              @input="validateFieldUniqueness('email', editForm.email, editingEmployeeId)"
            />
            <span v-if="asyncErrors.email" style="color: #dc3545; font-size: 12px; margin-top: 2px; display: block;">{{ asyncErrors.email }}</span>
          </div>
          <div>
            <label style="display: block; margin-bottom: 4px; font-size: 13px;">Паспорт *</label>
            <input
              :value="editForm.passport"
              type="text"
              inputmode="numeric"
              placeholder="1111 111111"
              maxlength="12"
              style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box;"
              :style="asyncErrors.passport ? 'border-color: #dc3545;' : ''"
              @input="onPassportInput('edit', $event)"
            />
            <span v-if="asyncErrors.passport" style="color: #dc3545; font-size: 12px; margin-top: 2px; display: block;">{{ asyncErrors.passport }}</span>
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
import { ref, onMounted } from 'vue'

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
  passport: '',
  positionId: null,
  role: 'doctor',
  password: ''
})

const createForm = ref(emptyEmployeeForm())
const editForm = ref(emptyEmployeeForm())

const asyncErrors = ref({
  email: '',
  phone: '',
  passport: ''
})

let searchTimer = null
let checkTimers = { email: null, phone: null, passport: null }

const onSearchInput = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    fetchEmployees()
  }, 300)
}

const formatPassportInput = (value) => {
  if (!value) return ''
  const digits = String(value).replace(/\D/g, '').slice(0, 10)
  if (digits.length > 4) {
    return `${digits.slice(0, 4)} ${digits.slice(4)}`
  }
  return digits
}

const formatPhoneInput = (value) => String(value || '').replace(/\D/g, '').slice(0, 11)

const onPhoneInput = (mode) => {
  const form = mode === 'create' ? createForm : editForm
  form.value.phone = formatPhoneInput(form.value.phone)
  validateFieldUniqueness('phone', form.value.phone, mode === 'edit' ? editingEmployeeId.value : null)
}

const onPassportInput = (mode, event) => {
  const form = mode === 'create' ? createForm : editForm
  form.value.passport = formatPassportInput(event.target.value)
  validateFieldUniqueness('passport', form.value.passport, mode === 'edit' ? editingEmployeeId.value : null)
}

const applyFieldErrorsFromResponse = (err) => {
  const data = err?.data?.data
  if (!data || typeof data !== 'object') return false

  let applied = false
  for (const field of ['email', 'phone', 'passport']) {
    const message = data[field]?.[0]
    if (message) {
      asyncErrors.value[field] = message
      applied = true
    }
  }
  return applied
}

const formatPassportDisplay = (passport) => {
  if (!passport) return '—'
  const strPassport = String(passport).trim()
  if (strPassport.length === 10) {
    return `${strPassport.slice(0, 4)} ${strPassport.slice(4)}`
  }
  return strPassport
}

const validateFieldUniqueness = (field, value, excludeId = null) => {
  clearTimeout(checkTimers[field])
  asyncErrors.value[field] = ''

  if (value === null || value === undefined) return
  const cleanValue = String(value).trim()
  
  if (!cleanValue) return

  if (field === 'phone') {
    if (!/^8\d{10}$/.test(cleanValue)) {
      asyncErrors.value.phone = 'Формат телефона должен быть 8********** (11 цифр)'
      return
    }
  }

  if (field === 'passport') {
    const passportDigits = cleanValue.replace(/\s/g, '')
    if (passportDigits.length !== 10) {
      asyncErrors.value.passport = 'Паспорт должен содержать 10 цифр'
      return
    }
  }

  if (field === 'email') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanValue)) {
      asyncErrors.value.email = 'Некорректный формат Email'
      return
    }
  }

  checkTimers[field] = setTimeout(async () => {
    try {
      const queryValue = field === 'passport' ? cleanValue.replace(/\s/g, '') : cleanValue

      const query = { field, value: queryValue }
      const excludedId = excludeId != null ? Number(excludeId) : null
      if (excludedId != null && Number.isFinite(excludedId) && excludedId > 0) {
        query.excludeId = excludedId
      }

      const res = await $fetch('/api/admin/employees/check-unique', { query })

      if (!res?.valid) {
        asyncErrors.value[field] = res.message || 'Значение уже используется'
      }
    } catch (err) {
      console.error('Ошибка проверки уникальности:', err)
    }
  }, 400)
}

const fetchEmployees = async () => {
  employeesLoading.value = true
  try {
    const query = {}
    if (employeeSearch.value && employeeSearch.value.trim()) {
      query.search = employeeSearch.value.trim()
    }
    const data = await $fetch('/api/admin/employees', { query })
    employees.value = Array.isArray(data) ? data : []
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
    const data = await $fetch('/api/reception/positions')
    positions.value = Array.isArray(data) ? data : []
  } catch (err) {
    console.error(err)
    positions.value = []
    showError('Не удалось загрузить должности')
  }
}

const openCreateEmployeeModal = () => {
  createForm.value = emptyEmployeeForm()
  asyncErrors.value = { email: '', phone: '', passport: '' }
  showCreateEmployeeModal.value = true
}

const closeCreateEmployeeModal = () => {
  showCreateEmployeeModal.value = false
}

const openEditEmployeeModal = (emp) => {
  if (!emp) return
  editingEmployeeId.value = emp.id
  asyncErrors.value = { email: '', phone: '', passport: '' }

  let formattedPassport = String(emp.passport || '').trim()
  if (formattedPassport.length === 10) {
    formattedPassport = `${formattedPassport.slice(0, 4)} ${formattedPassport.slice(4)}`
  }

  editForm.value = {
    lastName: emp.last_name || '',
    firstName: emp.first_name || '',
    middleName: emp.middle_name || '',
    phone: emp.phone || '',
    email: emp.email || '',
    passport: formattedPassport,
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
  if (!createForm.value.lastName || !createForm.value.firstName || !createForm.value.phone || !createForm.value.email || !createForm.value.password || !createForm.value.passport) {
    showError('Заполните обязательные поля')
    return
  }

  if (asyncErrors.value.email || asyncErrors.value.phone || asyncErrors.value.passport) {
    showError('Исправьте ошибки в форме перед сохранением')
    return
  }

  createSaving.value = true
  try {
    const payload = {
      ...createForm.value,
      passport: String(createForm.value.passport).replace(/\s/g, '')
    }

    await $fetch('/api/admin/employees/create', {
      method: 'POST',
      body: payload
    })
    closeCreateEmployeeModal()
    await fetchEmployees()
  } catch (err) {
    console.error(err)
    if (!applyFieldErrorsFromResponse(err)) {
      showError(err?.data?.message || 'Не удалось создать сотрудника')
    }
  } finally {
    createSaving.value = false
  }
}

const updateEmployee = async () => {
  if (!editingEmployeeId.value) return
  if (!editForm.value.lastName || !editForm.value.firstName || !editForm.value.phone || !editForm.value.email || !editForm.value.passport) {
    showError('Заполните обязательные поля')
    return
  }

  if (asyncErrors.value.email || asyncErrors.value.phone || asyncErrors.value.passport) {
    showError('Исправьте ошибки в форме перед сохранением')
    return
  }

  editSaving.value = true
  try {
    const { password, ...payload } = editForm.value
    payload.passport = String(payload.passport).replace(/\s/g, '')

    await $fetch(`/api/admin/employees/update/${editingEmployeeId.value}`, {
      method: 'PUT',
      body: payload
    })
    closeEditEmployeeModal()
    await fetchEmployees()
  } catch (err) {
    console.error(err)
    if (!applyFieldErrorsFromResponse(err)) {
      showError(err?.data?.message || 'Не удалось обновить сотрудника')
    }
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
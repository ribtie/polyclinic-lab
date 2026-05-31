<template>
  <div style="max-width: 500px; margin: 40px auto; font-family: sans-serif;">
    <h1>Регистрация пациента</h1>

    <!-- Общий блок ошибок от сервера -->
    <div v-if="globalError" style="color: #721c24; background-color: #f8d7da; padding: 12px; margin-bottom: 16px; border-radius: 4px; border: 1px solid #f5c6cb;">
      {{ globalError }}
    </div>

    <form @submit.prevent="handleRegister">
      
      <!-- ФИО -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
        <div>
          <label>Фамилия *</label><br />
          <input 
            :value="form.lastName" 
            @input="handleNameInput($event, 'lastName')"
            :class="{ 'error-input': displayErrors.lastName }"
            required 
            style="width: 100%; padding: 8px;" 
            placeholder="Иванов"
          />
          <span v-if="displayErrors.lastName" style="color: red; font-size: 12px;">{{ displayErrors.lastName }}</span>
        </div>
        <div>
          <label>Имя *</label><br />
          <input 
            :value="form.firstName" 
            @input="handleNameInput($event, 'firstName')"
            :class="{ 'error-input': displayErrors.firstName }"
            required 
            style="width: 100%; padding: 8px;" 
            placeholder="Иван"
          />
          <span v-if="displayErrors.firstName" style="color: red; font-size: 12px;">{{ displayErrors.firstName }}</span>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <label>Отчество</label><br />
        <input 
          :value="form.middleName" 
          @input="handleNameInput($event, 'middleName')"
          :class="{ 'error-input': displayErrors.middleName }"
          style="width: 100%; padding: 8px;" 
          placeholder="Иванович"
        />
        <span v-if="displayErrors.middleName" style="color: red; font-size: 12px;">{{ displayErrors.middleName }}</span>
      </div>

      <!-- Контакты -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
        <div>
          <label>Email *</label><br />
          <input 
            v-model="form.email" 
            @input="debouncedCheckUniqueness('email')"
            :class="{ 'error-input': displayErrors.email }"
            type="email" 
            required 
            style="width: 100%; padding: 8px;" 
          />
          <span v-if="checking.email" style="color: #666; font-size: 12px;">Проверка...</span>
          <span v-if="displayErrors.email" style="color: red; font-size: 12px;">{{ displayErrors.email }}</span>
        </div>
        <div>
          <label>Телефон *</label><br />
          <input 
            v-model="form.phone" 
            @input="handlePhoneInput"
            :class="{ 'error-input': displayErrors.phone }"
            type="tel" 
            required 
            style="width: 100%; padding: 8px;" 
            placeholder="89001234567"
            maxlength="11"
          />
          <span v-if="checking.phone" style="color: #666; font-size: 12px;">Проверка...</span>
          <span v-if="displayErrors.phone" style="color: red; font-size: 12px;">{{ displayErrors.phone }}</span>
        </div>
      </div>

      <!-- Паспорт и Дата рождения -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
        <div>
          <label>Паспорт (серия и номер) *</label><br />
          <input 
            v-model="form.passport" 
            @input="handlePassportInput"
            :class="{ 'error-input': displayErrors.passport }"
            required 
            style="width: 100%; padding: 8px;" 
            placeholder="0000 000000"
            maxlength="11"
          />
          <span v-if="checking.passport" style="color: #666; font-size: 12px;">Проверка...</span>
          <span v-if="displayErrors.passport" style="color: red; font-size: 12px;">{{ displayErrors.passport }}</span>
        </div>
        <div>
          <label>Дата рождения *</label><br />
          <input 
            v-model="form.birthDate" 
            @change="validateAge"
            :class="{ 'error-input': displayErrors.birthDate }"
            type="date" 
            required 
            style="width: 100%; padding: 8px;" 
          />
          <span v-if="displayErrors.birthDate" style="color: red; font-size: 12px;">{{ displayErrors.birthDate }}</span>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <label>Пол *</label><br />
        <select v-model="form.gender" required style="width: 100%; padding: 8px;">
          <option value="" disabled>Выберите пол</option>
          <option value="male">Мужской</option>
          <option value="female">Женский</option>
        </select>
      </div>

      <!-- Пароли -->
      <div style="margin-bottom: 12px;">
        <label>Пароль *</label><br />
        <input 
          v-model="form.password" 
          :type="showPasswords ? 'text' : 'password'"
          @input="formatPassword('password')"
          :class="{ 'error-input': displayErrors.password }"
          required 
          style="width: 100%; padding: 8px;" 
          placeholder="Минимум 8 символов, A-Z, a-z, 0-9, @"
        />
        <span v-if="displayErrors.password" style="color: red; font-size: 12px;">{{ displayErrors.password }}</span>
      </div>

      <!-- Кнопка просмотра/скрытия МЕЖДУ полями -->
      <div style="text-align: center; margin: 8px 0;">
        <button 
          type="button" 
          @click="showPasswords = !showPasswords"
          style="background: #f0f0f0; border: 1px solid #ccc; padding: 6px 12px; cursor: pointer; border-radius: 4px; font-size: 14px;"
        >
          {{ showPasswords ? '🙈 Скрыть пароли' : '👁️ Показать пароли' }}
        </button>
      </div>

      <div style="margin-bottom: 12px;">
        <label>Подтвердите пароль *</label><br />
        <input 
          v-model="form.confirmPassword" 
          :type="showPasswords ? 'text' : 'password'"
          @input="formatPassword('confirmPassword')"
          :class="{ 'error-input': displayErrors.confirmPassword }"
          required 
          style="width: 100%; padding: 8px;" 
          placeholder="Повторите пароль"
        />
        <span v-if="displayErrors.confirmPassword" style="color: red; font-size: 12px;">{{ displayErrors.confirmPassword }}</span>
      </div>

      <button 
        type="submit" 
        :disabled="loading || hasAnyError || isCheckingAny" 
        style="padding: 10px 24px; cursor: pointer; background: #28a745; color: white; border: none; border-radius: 4px; width: 100%; opacity: {{ loading || hasAnyError || isCheckingAny ? 0.6 : 1 }};"
      >
        {{ loading ? 'Регистрация...' : 'Зарегистрироваться' }}
      </button>
    </form>

    <p style="margin-top: 20px; text-align: center;">
      Уже есть аккаунт? <NuxtLink to="/login" style="color: #007bff; text-decoration: none;">Войти</NuxtLink>
    </p>
  </div>
</template>

<script setup lang="ts">
const form = ref({
  firstName: '',
  lastName: '',
  middleName: '',
  email: '',
  phone: '',
  passport: '',
  gender: '',
  birthDate: '',
  password: '',
  confirmPassword: ''
});

const globalError = ref('');
const loading = ref(false);
const showPasswords = ref(false);

// Состояние проверки уникальности (лоадеры)
const checking = ref({
  email: false,
  phone: false,
  passport: false
});

// Таймеры для debounce
const timers = ref<Record<string, any>>({
  email: null,
  phone: null,
  passport: null
});

// Ошибки уникальности (от сервера)
const uniqueErrors = ref<Record<string, string>>({});

const isCheckingAny = computed(() => Object.values(checking.value).some(v => v));

// --- 🔥 НОВАЯ ЛОГИКА ФОРМАТИРОВАНИЯ ФИО ---
// ... внутри <script setup>

// ... внутри <script setup>

function handleNameInput(e: Event, field: 'firstName' | 'lastName' | 'middleName') {
  const input = e.target as HTMLInputElement;
  let val = input.value;

  const isName = field === 'firstName';
  const isSurname = field === 'lastName';
  const separator = isName ? ' ' : (isSurname ? '-' : '');

  // 1. Фильтруем: оставляем только русские буквы и нужный разделитель
  const allowedRegex = separator ? new RegExp(`[^А-ЯЁа-яё${separator}]`, 'g') : /[^А-ЯЁа-яё]/g;
  val = val.replace(allowedRegex, '');

  if (separator) {
    // 2. Убираем разделитель в начале строки
    val = val.replace(new RegExp(`^${separator}`), '');
    
    // 3. Схлопываем двойные/тройные разделители в один
    val = val.replace(new RegExp(`${separator}{2,}`, 'g'), separator);

    const parts = val.split(separator);

    // 4. Если частей больше 2, обрезаем всё лишнее
    if (parts.length > 2) {
      val = parts[0] + separator + parts[1];
    }

    // 5. Запрещаем разделитель, если первая часть < 2 букв
    if (parts.length > 1 && parts[0].length < 2) {
      val = parts.join('');
    }
  }

  // 6. Форматируем регистр: КаждоеСловоСЗаглавной
  const formatPart = (str: string) => str.length > 0 ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : '';
  val = separator ? val.split(separator).map(formatPart).join(separator) : formatPart(val);

  // 7. Максимальная длина 15 символов
  if (val.length > 15) val = val.slice(0, 15);

  // 8. Применяем значение и синхронизируем DOM, чтобы курсор не прыгал
  form.value[field] = val;
  if (input.value !== val) {
    input.value = val;
  }
}

// ...

// ...

// --- Форматирование остальных полей ---
function handlePhoneInput(e: Event) {
  const input = e.target as HTMLInputElement;
  let val = input.value.replace(/\D/g, '');
  if (!val) { form.value.phone = ''; return; }
  if (val[0] !== '8') val = '8' + val.substring(1);
  if (val.length > 11) val = val.substring(0, 11);
  form.value.phone = val;
  debouncedCheckUniqueness('phone');
}

function handlePassportInput(e: Event) {
  const input = e.target as HTMLInputElement;
  let val = input.value.replace(/\D/g, '');
  if (val.length > 10) val = val.substring(0, 10);
  if (val.length > 4) val = val.substring(0, 4) + ' ' + val.substring(4);
  form.value.passport = val;
  debouncedCheckUniqueness('passport');
}

function formatPassword(field: 'password' | 'confirmPassword') {
  form.value[field] = form.value[field].replace(/\s/g, '');
}

// --- МГНОВЕННАЯ ВАЛИДАЦИЯ ФОРМАТА (Computed) ---
function validateNameField(value: string, separator: string, label: string): string | null {
  if (!value) return null;
  if (value.length > 15) return `Максимум 15 символов`;
  
  const parts = separator ? value.split(separator) : [value];
  if (parts.length > 2) return `Допускается не более двух частей`;

  for (const part of parts) {
    if (part.length < 2) return `Каждая часть "${label}" минимум из 2 букв`;
    if (!/^[А-ЯЁ][а-яё]+$/.test(part)) return `Только русские буквы, с заглавной`;
  }
  return null;
}

const formatErrors = computed(() => {
  const errors: Record<string, string> = {};

  const firstNameErr = validateNameField(form.value.firstName, ' ', 'Имя');
  if (firstNameErr) errors.firstName = firstNameErr;

  const lastNameErr = validateNameField(form.value.lastName, '-', 'Фамилия');
  if (lastNameErr) errors.lastName = lastNameErr;

  const middleNameErr = validateNameField(form.value.middleName, '', 'Отчество');
  if (middleNameErr) errors.middleName = middleNameErr;

  if (form.value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email)) {
    errors.email = 'Некорректный email';
  }

  if (form.value.phone && !/^8\d{10}$/.test(form.value.phone)) {
    errors.phone = 'Формат: 89001234567 (11 цифр)';
  }

  if (form.value.passport) {
    const cleanPassport = form.value.passport.replace(/\s/g, '');
    if (!/^\d{10}$/.test(cleanPassport)) {
      errors.passport = '10 цифр (0000 000000)';
    }
  }

  if (form.value.birthDate) {
    const today = new Date();
    const birth = new Date(form.value.birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    if (age < 18) errors.birthDate = 'Регистрация с 18 лет';
  }

  if (form.value.password) {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(form.value.password)) {
      errors.password = 'Мин. 8 символов, A-Z, a-z, цифра, спецсимвол (!@#$%...)';
    }
  }

  if (form.value.confirmPassword) {
    if (form.value.confirmPassword !== form.value.password) {
      errors.confirmPassword = 'Пароли не совпадают';
    }
  }

  return errors;
});

const displayErrors = computed(() => ({
  ...formatErrors.value,
  ...uniqueErrors.value
}));

const hasAnyError = computed(() => Object.keys(displayErrors.value).length > 0);

// --- Логика Debounce для уникальности ---
function debouncedCheckUniqueness(field: 'email' | 'phone' | 'passport') {
  const val = form.value[field];
  if (!val || formatErrors.value[field]) {
    checking.value[field] = false;
    delete uniqueErrors.value[field];
    if (timers.value[field]) { clearTimeout(timers.value[field]); timers.value[field] = null; }
    return;
  }
  if (timers.value[field]) clearTimeout(timers.value[field]);
  timers.value[field] = setTimeout(async () => { await checkUniqueness(field); }, 500);
}

async function checkUniqueness(field: 'email' | 'phone' | 'passport') {
  const val = form.value[field];
  if (!val) return;
  checking.value[field] = true;
  try {
    let queryValue = val;
    if (field === 'passport') queryValue = val.replace(/\s/g, '');
    const response = await $fetch('/api/auth/check-unique', { method: 'GET', query: { field, value: queryValue } });
    if (!response.isUnique) {
      const map: Record<string, string> = { email: 'Email', phone: 'Телефон', passport: 'Паспорт' };
      uniqueErrors.value[field] = `${map[field]} уже зарегистрирован`;
    }
  } catch (e) { console.error('Ошибка проверки уникальности:', e); } 
  finally { checking.value[field] = false; }
}

// --- Отправка формы ---
async function handleRegister() {
  globalError.value = '';
  if (hasAnyError.value) return;

  await Promise.all([
    form.value.email ? checkUniqueness('email') : Promise.resolve(),
    form.value.phone ? checkUniqueness('phone') : Promise.resolve(),
    form.value.passport ? checkUniqueness('passport') : Promise.resolve()
  ]);

  if (Object.keys(uniqueErrors.value).length > 0) return;
  loading.value = true;

  try {
    await $fetch('/api/auth/register', { method: 'POST', body: form.value });
    await $fetch('/api/auth/login', { method: 'POST', body: { email: form.value.email, password: form.value.password } })
      .then(data => {
        const auth = useAuthStore();
        auth.user = data;
        localStorage.setItem('clinic_user', JSON.stringify(data));
      });
    navigateTo('/patient/dashboard');
  } catch (e: any) {
    if (e.statusCode === 409) globalError.value = e.data?.message || e.statusMessage || 'Такие данные уже зарегистрированы.';
    else if (e.statusCode === 400 && e.data) globalError.value = Array.isArray(Object.values(e.data)[0]) ? Object.values(e.data)[0][0] : e.statusMessage;
    else globalError.value = e.statusMessage || 'Ошибка при регистрации.';
  } finally { loading.value = false; }
}
</script>

<style scoped>
.error-input {
  border: 1px solid red !important;
  background-color: #fff0f0;
}
</style>
<template>
  <div style="max-width: 400px; margin: 80px auto; font-family: sans-serif;">
    <h1>Вход в клинику</h1>

    <div v-if="error" style="color: #721c24; background-color: #f8d7da; border-color: #f5c6cb; padding: 12px; margin-bottom: 16px; border-radius: 4px; border: 1px solid;">
      {{ error }}
    </div>

    <div v-if="logoutNotice" style="color: #856404; background-color: #fff3cd; border: 1px solid #ffeeba; padding: 12px; margin-bottom: 16px; border-radius: 4px;">
      {{ logoutNotice }}
    </div>

    <form @submit.prevent="handleLogin">
      
      <div style="margin-bottom: 12px;">
        <label>Email *</label><br />
        <input 
          :value="email" 
          @input="handleEmailInput"
          @keydown.space.prevent
          :class="{ 'error-input': emailStatus === 'not_found' }"
          type="text" 
          required 
          style="width: 100%; padding: 8px; box-sizing: border-box;" 
          placeholder="test@test.com"
          autocomplete="username"
        />
        <span v-if="checkingEmail" style="color: #666; font-size: 12px; display: block; margin-top: 4px;">
          Проверка...
        </span>
        <span v-else-if="emailStatus === 'found'" style="color: #28a745; font-size: 12px; display: block; margin-top: 4px;">
          {{ emailMessage }}
        </span>
        <span v-else-if="emailStatus === 'not_found'" style="color: #dc3545; font-size: 12px; display: block; margin-top: 4px;">
          {{ emailMessage }}
        </span>
      </div>

      <div style="margin-bottom: 12px; position: relative;">
        <label>Пароль *</label><br />
        <input 
          :value="password" 
          @input="handlePasswordInput"
          @keydown.space.prevent
          :type="showPassword ? 'text' : 'password'"
          required 
          style="width: 100%; padding: 8px; padding-right: 35px; box-sizing: border-box;" 
          placeholder="123456"
          autocomplete="current-password"
        />
        <button 
          type="button" 
          @click="showPassword = !showPassword"
          style="position: absolute; right: 8px; top: 32px; background: none; border: none; cursor: pointer; color: #666; font-size: 18px; padding: 0;"
          :title="showPassword ? 'Скрыть пароль' : 'Показать пароль'"
        >
          {{ showPassword ? '🙈' : '👁️' }}
        </button>
      </div>

      <button 
        type="submit" 
        :disabled="loading || emailStatus === 'not_found' || checkingEmail" 
        :style="{ padding: '10px 24px', cursor: 'pointer', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px', width: '100%', opacity: loading || emailStatus === 'not_found' || checkingEmail ? 0.6 : 1 }"
      >
        {{ loading ? 'Вход...' : 'Войти' }}
      </button>
    </form>

    <p style="margin-top: 20px; text-align: center;">
      Нет аккаунта? <NuxtLink to="/register" style="color: #007bff; text-decoration: none;">Зарегистрироваться</NuxtLink>
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

const auth = useAuthStore();

const email = ref('');
const password = ref('');
const error = ref('');
const logoutNotice = ref('');
const loading = ref(false);
const showPassword = ref(false);

const checkingEmail = ref(false);
const emailStatus = ref<'idle' | 'found' | 'not_found'>('idle');
const emailMessage = ref('');
const emailTimer = ref<any>(null);

onMounted(() => {
  const reason = sessionStorage.getItem('logout_reason');
  if (reason) {
    logoutNotice.value = reason;
    sessionStorage.removeItem('logout_reason');
  }

  if (auth.isLoggedIn) {
    navigateTo('/');
  }
});

function handleEmailInput(e: Event) {
  const input = e.target as HTMLInputElement;
  const val = input.value.replace(/\s/g, '');
  
  email.value = val;
  if (input.value !== val) input.value = val;
  
  debouncedCheckEmail();
}

function handlePasswordInput(e: Event) {
  const input = e.target as HTMLInputElement;
  const val = input.value.replace(/\s/g, '');
  
  password.value = val;
  if (input.value !== val) input.value = val;
}

function debouncedCheckEmail() {
  if (!email.value) {
    emailStatus.value = 'idle';
    emailMessage.value = '';
    if (emailTimer.value) { clearTimeout(emailTimer.value); emailTimer.value = null; }
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.value)) {
    emailStatus.value = 'not_found';
    emailMessage.value = 'Некорректный формат email';
    return;
  }

  if (emailTimer.value) clearTimeout(emailTimer.value);
  emailTimer.value = setTimeout(async () => { await checkEmailExists(); }, 500);
}

async function checkEmailExists() {
  if (!email.value) return;
  checkingEmail.value = true;
  emailStatus.value = 'idle';

  try {
    const response = await $fetch<any>('/api/auth/check-email', {
      method: 'GET',
      query: { email: email.value }
    });

    if (response.exists) {
      emailStatus.value = 'found';
      emailMessage.value = response.message;
    } else {
      emailStatus.value = 'not_found';
      emailMessage.value = response.message;
    }
  } catch (e) {
    console.error('Ошибка проверки email:', e);
    emailStatus.value = 'idle';
    emailMessage.value = '';
  } finally {
    checkingEmail.value = false;
  }
}

async function handleLogin() {
  error.value = '';
  
  if (emailStatus.value === 'not_found') {
    error.value = 'Аккаунт с таким email не найден. Проверьте адрес или зарегистрируйтесь.';
    return;
  }
  
  loading.value = true;
  
  try {
    await auth.login(email.value, password.value);
    const role = auth.role;
    if (role === 'admin') navigateTo('/admin/employees');
    else if (role === 'doctor') navigateTo('/doctor/appointments');
    else if (role === 'receptionist' || role === 'reception') navigateTo('/reception/dashboard');
    else if (role === 'patient') navigateTo('/patient/dashboard');
    else navigateTo('/');
  } catch (e: any) {
    console.error(e);
    if (e.statusCode === 401) {
      error.value = 'Неверный пароль.';
    } else if (e.statusCode === 400) {
      error.value = 'Проверьте правильность введенных данных.';
    } else {
      error.value = e.message || 'Произошла ошибка при входе.';
    }
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.error-input {
  border: 1px solid #dc3545 !important;
  background-color: #fff5f5;
}
</style>
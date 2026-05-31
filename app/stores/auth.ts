import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { LAST_ACTIVITY_COOKIE } from '../constants/session';

export const useAuthStore = defineStore('auth', () => {
  const userCookie = useCookie<any>('clinic_user', {
    maxAge: 60 * 45,
    watch: true
  });

  const lastActivityCookie = useCookie<string | null>(LAST_ACTIVITY_COOKIE, {
    maxAge: 60 * 45,
    sameSite: 'lax',
    path: '/'
  });

  const user = ref<any>(userCookie.value || null);

  const isLoggedIn = computed(() => !!user.value?.id);
  const role = computed(() => user.value?.role || null);
  const token = computed(() => user.value?.token || null);
  const first_name = computed(() => user.value?.first_name || null);
  const middle_name = computed(() => user.value?.middle_name || null);
  async function login(email: string, password: string) {
    const data: any = await $fetch('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    user.value = data;
    userCookie.value = data;
    lastActivityCookie.value = String(Date.now());
  }

  async function initAuth() {
    try {
      const data: any = await $fetch('/api/auth/me');
      user.value = { ...user.value, ...data };
      userCookie.value = user.value;
      lastActivityCookie.value = String(Date.now());
    } catch {
      user.value = null;
      userCookie.value = null;
    }
  }

  async function logout(options?: { reason?: string }) {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network issues on logout
    }
    user.value = null;
    userCookie.value = null;
    lastActivityCookie.value = null;

    if (import.meta.client && options?.reason) {
      sessionStorage.setItem('logout_reason', options.reason);
    }

    navigateTo('/login');
  }

  return { user, token, isLoggedIn, role,first_name, middle_name, login, initAuth, logout };
});
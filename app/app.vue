<template>
  <div class="app-shell">
    <AppHeader />
    <NuxtPage />
    <AppToast />
    <AppConfirmDialog />
  </div>
</template>

<style>
html,
body,
.app-shell {
  margin: 0;
  font-family: Inter, "Segoe UI", Roboto, Arial, sans-serif;
  color: #111827;
  background: #f8fafc;
}
</style>

<script setup lang="ts">
const auth = useAuthStore()

onMounted(() => {
  auth.initAuth()
})
</script>

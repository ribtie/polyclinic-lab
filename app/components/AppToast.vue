<template>
  <Transition name="toast">
    <div
      v-if="toastMessage"
      class="toast"
      :class="`toast--${toastType}`"
      role="status"
    >
      <span>{{ toastMessage }}</span>
      <button type="button" aria-label="Закрыть" @click="clearToast">&times;</button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const { toastMessage, toastType, clearToast } = useAppToast()
</script>

<style scoped>
.toast {
  position: fixed;
  bottom: 20px;
  right: 20px;
  color: white;
  padding: 16px 24px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  display: flex;
  align-items: center;
  gap: 12px;
  z-index: 3000;
  max-width: min(420px, calc(100vw - 32px));
}

.toast--error {
  background: #dc3545;
}

.toast--success {
  background: #198754;
}

.toast--info {
  background: #0d6efd;
}

.toast button {
  background: none;
  border: none;
  color: white;
  font-size: 18px;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  flex-shrink: 0;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>

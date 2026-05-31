<template>
  <div
    v-if="confirmState.open"
    class="overlay"
    @click.self="rejectConfirm"
  >
    <div class="dialog" role="dialog" aria-modal="true" :aria-label="confirmState.title">
      <h3 class="title">{{ confirmState.title }}</h3>
      <p class="message">{{ confirmState.message }}</p>
      <div class="actions">
        <button type="button" class="btn btn--secondary" @click="rejectConfirm">
          {{ confirmState.cancelLabel }}
        </button>
        <button type="button" class="btn btn--primary" @click="acceptConfirm">
          {{ confirmState.confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { confirmState, acceptConfirm, rejectConfirm } = useAppConfirm()
</script>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2500;
  padding: 16px;
}

.dialog {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  width: min(420px, 100%);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.title {
  margin: 0 0 12px;
  font-size: 18px;
  color: #111827;
}

.message {
  margin: 0 0 20px;
  color: #374151;
  line-height: 1.5;
  white-space: pre-wrap;
}

.actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.btn {
  border: none;
  border-radius: 8px;
  padding: 10px 16px;
  cursor: pointer;
  font-size: 14px;
  font-family: inherit;
}

.btn--secondary {
  background: #e5e7eb;
  color: #111827;
}

.btn--primary {
  background: #2563eb;
  color: #fff;
}
</style>

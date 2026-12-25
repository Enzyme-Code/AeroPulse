<script setup lang="ts">
withDefaults(defineProps<{
  message?: string
  compact?: boolean
}>(), {
  message: '資料載入失敗，請稍後再試。',
  compact: false
})

defineEmits<{
  retry: []
}>()
</script>

<template>
  <div
    role="alert"
    class="flex flex-col items-center justify-center gap-3 text-center text-on-surface-variant"
    :class="compact ? 'rounded-xl p-8 min-h-[240px]' : 'glass-card rounded-xl p-12 min-h-[40vh]'"
  >
    <span class="material-symbols-outlined text-error text-4xl" aria-hidden="true">error</span>
    <p class="font-body-md text-body-md text-on-surface">{{ message }}</p>
    <button
      type="button"
      class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-title-sm text-title-sm hover:opacity-90 transition-opacity"
      @click="$emit('retry')"
    >
      <span class="material-symbols-outlined text-[18px]">refresh</span>
      <span>重新載入</span>
    </button>
  </div>
</template>

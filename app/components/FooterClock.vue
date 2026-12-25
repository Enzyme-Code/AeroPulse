<script setup lang="ts">
// Isolated 1-second clock so the parent layout does not re-render every second.
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  now.value = Date.now()
  timer = setInterval(() => { now.value = Date.now() }, 1_000)
})

onUnmounted(() => {
  clearInterval(timer)
})

const timestamp = computed(() => formatTaipeiFooterTimestamp(now.value))
</script>

<template>
  <span class="flex items-center gap-1">
    <span class="material-symbols-outlined text-[14px]">schedule</span>
    {{ timestamp }}
  </span>
</template>

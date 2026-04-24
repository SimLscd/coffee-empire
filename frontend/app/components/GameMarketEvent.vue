<script setup lang="ts">
import type { GameEvent } from '~/composables/useGame'

const props = defineProps<{ event: GameEvent }>()

const isHausse = computed(() => props.event.priceMultiplier && props.event.priceMultiplier > 1)

const remainingSeconds = ref(0)
const progressPercent = computed(() =>
  Math.max(0, Math.min(100, (remainingSeconds.value / props.event.duration) * 100))
)

let timer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  updateRemaining()
  timer = setInterval(updateRemaining, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

function updateRemaining() {
  const diff = Math.max(0, Math.floor((new Date(props.event.expiresAt).getTime() - Date.now()) / 1000))
  remainingSeconds.value = diff
}
</script>

<template>
  <div
    class="rounded-xl p-4 border"
    :class="isHausse ? 'bg-[#FEF2F2] border-[#DC2626]/20' : 'bg-[#ECFDF5] border-[#059669]/20'"
  >
    <div class="flex items-center gap-2 mb-2">
      <span class="text-lg">{{ isHausse ? '📈' : '📉' }}</span>
      <span class="text-sm font-bold text-[#1A1A1A] uppercase tracking-wide">{{ event.title }}</span>
    </div>

    <p class="text-[13px] text-[#1A1A1A] leading-relaxed mb-3">
      {{ event.content }}
    </p>

    <div class="flex items-center justify-between text-[13px] mb-2">
      <span
        class="font-semibold"
        :class="isHausse ? 'text-[#DC2626]' : 'text-[#059669]'"
      >
        Prix grains : ×{{ event.priceMultiplier?.toFixed(1) }}
      </span>
      <span class="text-[#6B7280] tabular-nums">{{ remainingSeconds }}s</span>
    </div>

    <div class="h-1.5 rounded-full overflow-hidden" :class="isHausse ? 'bg-[#DC2626]/10' : 'bg-[#059669]/10'">
      <div
        class="h-full rounded-full transition-all duration-1000"
        :class="isHausse ? 'bg-[#DC2626]' : 'bg-[#059669]'"
        :style="{ width: progressPercent + '%' }"
      />
    </div>
  </div>
</template>

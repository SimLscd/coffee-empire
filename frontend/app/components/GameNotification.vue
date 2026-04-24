<script setup lang="ts">
import type { GameEvent } from '~/composables/useGame'

defineProps<{ event: GameEvent }>()

function icon(type: string) {
  switch (type) {
    case 'milestone': return '☕'
    case 'phase_change': return '🎉'
    case 'bean_shortage': return '⚠️'
    default: return '📋'
  }
}

function timeAgo(dateStr: string) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (diff < 60) return `${diff}s`
  if (diff < 3600) return `${Math.floor(diff / 60)}min`
  return `${Math.floor(diff / 3600)}h`
}
</script>

<template>
  <div class="flex items-start gap-2.5 py-2 px-3 bg-white rounded-lg shadow-sm">
    <span class="text-sm shrink-0 mt-0.5">{{ icon(event.triggerType) }}</span>
    <div class="flex-1 min-w-0">
      <p class="text-[13px] text-[#1A1A1A] leading-snug">{{ event.content }}</p>
      <p class="text-[11px] text-[#9CA3AF] mt-0.5">il y a {{ timeAgo(event.createdAt) }}</p>
    </div>
  </div>
</template>

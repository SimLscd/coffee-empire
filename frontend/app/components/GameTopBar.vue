<script setup lang="ts">
import type { GameState } from '~/composables/useGame'

const props = defineProps<{ state: GameState }>()

const game = useGame()

const formattedMoney = computed(() =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(props.state.money)
)

const hasRevenueTracker = computed(() =>
  props.state.purchasedUpgrades.includes(
    game.upgrades.value.find(u => u.slug === 'revenue-tracker')?.id ?? -1
  )
)

const revenuePerSec = computed(() => {
  const salesPerSec = (props.state.demand / 100) * 5 * props.state.shopsCount
  return salesPerSec * props.state.cupPrice
})
</script>

<template>
  <div class="h-16 bg-white shadow-sm flex items-center justify-between px-6 shrink-0">
    <span class="text-base font-semibold text-[#1A1A1A]">Coffee Empire</span>

    <div class="flex items-center gap-2">
      <span class="text-lg">☕</span>
      <span class="text-2xl font-bold text-[#1A1A1A] tabular-nums">{{ state.totalCoffeesProduced.toLocaleString('fr-FR') }}</span>
      <span class="text-sm text-[#6B7280]">cafés produits</span>
    </div>

    <div class="flex items-center gap-4">
      <span class="text-lg font-semibold text-[#2563EB] tabular-nums">{{ formattedMoney }}</span>
      <span v-if="hasRevenueTracker" class="text-sm text-[#059669] tabular-nums font-medium">+{{ revenuePerSec.toFixed(2) }} €/s</span>
      <span class="text-sm text-[#6B7280] tabular-nums">{{ state.productionPerSec.toFixed(1) }} ☕/s</span>
    </div>
  </div>
</template>

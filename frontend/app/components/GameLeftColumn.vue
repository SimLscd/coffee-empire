<script setup lang="ts">
import type { GameState } from '~/composables/useGame'

const props = defineProps<{ state: GameState }>()
const game = useGame()

const demandColor = computed(() => {
  if (props.state.demand >= 60) return 'bg-[#059669]'
  if (props.state.demand >= 30) return 'bg-[#F59E0B]'
  return 'bg-[#DC2626]'
})

// Hold-to-repeat: starts at 0.01, accelerates to 0.10 after 1s
let holdTimer: ReturnType<typeof setInterval> | null = null
let holdCount = 0

function changePrice(delta: number) {
  const step = holdCount > 20 ? 0.10 : 0.01
  const actualDelta = delta > 0 ? step : -step
  const newPrice = Math.round((props.state.cupPrice + actualDelta) * 100) / 100
  if (newPrice < 0.01) return
  game.setPrice(newPrice)
}

function startHold(delta: number) {
  holdCount = 0
  changePrice(delta)
  holdTimer = setInterval(() => {
    holdCount++
    changePrice(delta)
  }, 80)
}

function stopHold() {
  if (holdTimer) {
    clearInterval(holdTimer)
    holdTimer = null
  }
  holdCount = 0
}
</script>

<template>
  <div class="w-[280px] shrink-0 flex flex-col gap-2.5 p-3 overflow-y-auto">
    <!-- Prepare Button -->
    <button
      class="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.97] transition-all text-white rounded-xl flex flex-col items-center gap-0.5"
      @click="game.click()"
    >
      <span class="font-semibold text-base">Préparer un café</span>
      <span class="text-xs text-white/60">+{{ state.clickPower }} café · {{ state.beansPerCoffee }}g/café</span>
    </button>

    <!-- Ventes -->
    <div class="bg-white rounded-xl shadow-sm p-3.5 flex flex-col gap-2">
      <span class="text-[13px] font-semibold text-[#6B7280] tracking-wide">VENTES</span>
      <div class="flex items-end gap-2">
        <span class="text-3xl font-bold text-[#1A1A1A] tabular-nums">{{ state.coffeesInStock }}</span>
        <span class="text-sm text-[#6B7280] mb-1">en stock</span>
      </div>

      <!-- Prix -->
      <div class="flex items-center justify-between">
        <button
          class="w-9 h-9 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center text-[#1A1A1A] font-bold text-lg hover:bg-[#F3F4F6] active:scale-90 transition-all select-none"
          @mousedown="startHold(-1)"
          @mouseup="stopHold"
          @mouseleave="stopHold"
          @touchstart.prevent="startHold(-1)"
          @touchend="stopHold"
        >
          −
        </button>
        <span class="text-xl font-bold text-[#1A1A1A] tabular-nums">
          {{ state.cupPrice.toFixed(2) }} €
        </span>
        <button
          class="w-9 h-9 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center text-[#1A1A1A] font-bold text-lg hover:bg-[#F3F4F6] active:scale-90 transition-all select-none"
          @mousedown="startHold(1)"
          @mouseup="stopHold"
          @mouseleave="stopHold"
          @touchstart.prevent="startHold(1)"
          @touchend="stopHold"
        >
          +
        </button>
      </div>

      <!-- Demande -->
      <div class="flex items-center gap-2">
        <span class="text-[13px] text-[#6B7280]">Demande</span>
        <div class="flex-1 h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden">
          <div :class="demandColor" class="h-full rounded-full transition-all duration-500" :style="{ width: state.demand + '%' }" />
        </div>
        <span class="text-[13px] text-[#6B7280] tabular-nums">{{ Math.round(state.demand) }}%</span>
      </div>

      <span class="text-[13px] text-[#6B7280] tabular-nums">{{ (state.demand / 100 * 5 * state.shopsCount).toFixed(1) }} /sec</span>
    </div>

    <!-- Marketing -->
    <div class="bg-white rounded-xl shadow-sm p-3.5 flex flex-col gap-2">
      <span class="text-[13px] font-semibold text-[#6B7280] tracking-wide">MARKETING</span>
      <span class="text-lg font-bold text-[#1A1A1A]">Niveau {{ state.marketingLevel }}</span>
      <button
        class="w-full h-9 rounded-lg border border-[#E5E7EB] text-sm text-[#1A1A1A] hover:bg-[#F8F9FA] transition-colors disabled:opacity-40"
        :disabled="state.money < state.nextMarketingCost"
        @click="game.investMarketing()"
      >
        Investir — {{ state.nextMarketingCost.toLocaleString('fr-FR') }} €
      </button>
    </div>

    <!-- Grains -->
    <div class="bg-white rounded-xl shadow-sm p-3.5 flex flex-col gap-2">
      <span class="text-[13px] font-semibold text-[#6B7280] tracking-wide">GRAINS DE CAFÉ</span>
      <div class="flex items-end gap-1.5">
        <span
          class="text-2xl font-bold tabular-nums transition-colors duration-300"
          :class="state.beansStock < 50 ? 'text-[#DC2626]' : 'text-[#1A1A1A]'"
        >{{ Math.round(state.beansStock) }} g</span>
      </div>
      <div class="flex items-center justify-between text-[13px] text-[#6B7280]">
        <span>{{ state.beanPrice.toFixed(2) }} € / 500g</span>
      </div>
      <button
        class="w-full h-9 rounded-lg border border-[#E5E7EB] text-sm text-[#1A1A1A] hover:bg-[#F8F9FA] transition-colors disabled:opacity-40"
        :disabled="state.money < state.beanPrice"
        @click="game.buyBeans(500)"
      >
        Acheter — {{ state.beanPrice.toFixed(2) }} €
      </button>
    </div>

    <!-- Baristas -->
    <div class="bg-white rounded-xl shadow-sm p-3.5 flex flex-col gap-2">
      <span class="text-[13px] font-semibold text-[#6B7280] tracking-wide">BARISTAS</span>
      <div class="flex items-end gap-2">
        <span class="text-3xl font-bold text-[#1A1A1A] tabular-nums">{{ state.baristaCount }}</span>
        <span class="text-sm text-[#6B7280] mb-1">baristas</span>
      </div>
      <span class="text-sm text-[#2563EB] tabular-nums">{{ state.productionPerSec.toFixed(1) }} ☕/sec</span>
      <button
        class="w-full h-9 rounded-lg border border-[#E5E7EB] text-sm text-[#1A1A1A] hover:bg-[#F8F9FA] transition-colors disabled:opacity-40"
        :disabled="state.money < state.nextBaristaCost"
        @click="game.hireBarista()"
      >
        Embaucher — {{ state.nextBaristaCost.toLocaleString('fr-FR') }} €
      </button>
    </div>
  </div>
</template>

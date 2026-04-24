<script setup lang="ts">
import type { Upgrade } from '~/composables/useGame'

const props = defineProps<{ upgrade: Upgrade; money: number }>()
const game = useGame()

const canBuy = computed(() => !props.upgrade.purchased && props.upgrade.unlockable && props.money >= props.upgrade.cost)
</script>

<template>
  <div
    class="bg-white rounded-xl shadow-sm p-3.5 flex flex-col gap-1.5 transition-opacity"
    :class="upgrade.purchased ? 'opacity-50' : ''"
  >
    <span class="text-sm font-semibold text-[#1A1A1A]">{{ upgrade.name }}</span>
    <span class="text-[13px] text-[#6B7280]">{{ upgrade.description }}</span>
    <button
      v-if="!upgrade.purchased"
      class="mt-auto self-start px-4 py-1.5 rounded-lg text-sm font-medium transition-colors"
      :class="canBuy
        ? 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
        : 'bg-[#F3F4F6] text-[#9CA3AF] cursor-not-allowed'"
      :disabled="!canBuy"
      @click="game.purchaseUpgrade(upgrade.id)"
    >
      {{ upgrade.cost.toLocaleString('fr-FR') }} €
    </button>
    <span v-else class="mt-auto text-sm text-[#059669] font-medium">✓ Acheté</span>
  </div>
</template>

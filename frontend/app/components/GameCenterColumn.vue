<script setup lang="ts">
import type { GameState } from '~/composables/useGame'

const props = defineProps<{ state: GameState }>()
const game = useGame()
</script>

<template>
  <div class="flex-1 flex flex-col gap-2.5 p-3 px-6 overflow-y-auto">
    <!-- Projects Section (Phase 2+) -->
    <div v-if="state.phase >= 2">
      <div class="flex items-center gap-2.5 mb-2.5">
        <h2 class="text-xl font-semibold text-[#1A1A1A]">
          Projets
        </h2>
        <span
          v-if="state.phase === 2"
          class="text-[11px] font-semibold bg-[#EFF6FF] text-[#2563EB] px-2 py-0.5 rounded-md uppercase tracking-wide"
        >Nouveau</span>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <GameProjectCard
          v-for="u in game.upgrades.value.filter(u => u.phase === 2)"
          :key="u.id"
          :upgrade="u"
          :money="state.money"
        />
      </div>
    </div>

    <!-- Expansion Section (Phase 3) -->
    <div v-if="state.phase >= 3" class="mt-2">
      <div class="flex items-center gap-2.5 mb-2.5">
        <h2 class="text-xl font-semibold text-[#1A1A1A]">
          Expansion
        </h2>
        <span
          v-if="state.phase === 3 && state.shopsCount <= 2"
          class="text-[11px] font-semibold bg-[#EFF6FF] text-[#2563EB] px-2 py-0.5 rounded-md uppercase tracking-wide"
        >Nouveau</span>
      </div>

      <!-- Shops Card -->
      <div class="bg-white rounded-xl shadow-sm p-3 flex flex-col gap-1.5 mb-2.5">
        <div class="flex items-end gap-2">
          <span class="text-4xl font-bold text-[#1A1A1A] tabular-nums">{{ state.shopsCount }}</span>
          <span class="text-base text-[#6B7280] mb-1">boutiques</span>
        </div>
        <span class="text-sm text-[#2563EB]">×{{ state.shopsCount }} capacité de ventes</span>

        <!-- Progress bar -->
        <div class="flex items-center gap-2 mt-1">
          <div class="flex-1 h-2 bg-[#F3F4F6] rounded-full overflow-hidden">
            <div
              class="h-full bg-[#059669] rounded-full transition-all"
              :style="{ width: (state.shopsCount / 10 * 100) + '%' }"
            />
          </div>
          <span class="text-sm text-[#6B7280] tabular-nums">{{ state.shopsCount }} / 10</span>
        </div>

        <button
          class="w-full h-10 mt-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm transition-colors disabled:opacity-40"
          :disabled="!state.nextShopCost || state.money < state.nextShopCost"
          @click="game.buyShop()"
        >
          Ouvrir une boutique — {{ state.nextShopCost?.toLocaleString('fr-FR') }} €
        </button>
      </div>

      <!-- Advanced upgrades -->
      <div class="grid grid-cols-2 gap-2">
        <GameProjectCard
          v-for="u in game.upgrades.value.filter(u => u.phase === 3)"
          :key="u.id"
          :upgrade="u"
          :money="state.money"
        />
      </div>
    </div>

    <!-- Victory -->
    <div v-if="state.victory" class="bg-[#ECFDF5] border border-[#059669] rounded-xl p-6 text-center mt-4">
      <p class="text-2xl font-bold text-[#059669]">
        Victoire !
      </p>
      <p class="text-[#6B7280] mt-1">
        Vous avez conquis le marché du café avec {{ state.shopsCount }} boutiques !
      </p>
    </div>
  </div>
</template>

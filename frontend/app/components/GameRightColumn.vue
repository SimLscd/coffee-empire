<script setup lang="ts">
const game = useGame()

const marketEvent = computed(() =>
  game.events.value.find(e => e.category === 'market')
)

const systemEvents = computed(() =>
  game.events.value
    .filter(e => e.category === 'system')
    .slice(0, 5)
)
</script>

<template>
  <div class="w-[300px] shrink-0 flex flex-col gap-4 p-4 overflow-hidden">
    <!-- Market Event Section -->
    <div>
      <span class="text-[13px] font-semibold text-[#6B7280] tracking-wide uppercase">Marché du café</span>
      <div class="h-px bg-[#F3F4F6] mt-2 mb-3" />

      <GameMarketEvent v-if="marketEvent" :event="marketEvent" />
      <p v-else class="text-sm text-[#9CA3AF] text-center py-4">
        Aucun événement en cours
      </p>
    </div>

    <!-- System Notifications Section -->
    <div class="flex-1 flex flex-col overflow-hidden">
      <span class="text-[13px] font-semibold text-[#6B7280] tracking-wide uppercase">Notifications</span>
      <div class="h-px bg-[#F3F4F6] mt-2 mb-3" />

      <div class="flex-1 flex flex-col gap-1.5 overflow-y-auto">
        <TransitionGroup name="notif">
          <GameNotification
            v-for="event in systemEvents"
            :key="event.id"
            :event="event"
          />
        </TransitionGroup>

        <p v-if="systemEvents.length === 0" class="text-sm text-[#9CA3AF] text-center py-4">
          Aucune notification
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.notif-enter-active {
  transition: all 0.3s ease-out;
}
.notif-leave-active {
  transition: all 0.2s ease-in;
}
.notif-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}
.notif-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
</style>

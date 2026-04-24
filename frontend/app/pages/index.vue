<script setup lang="ts">
const { isLoggedIn } = useAuth()
const router = useRouter()
const game = useGame()

const error = ref('')
const loading = ref(true)

watch(isLoggedIn, (v) => { if (!v) router.push('/login') }, { immediate: true })

async function loadGame() {
  error.value = ''
  loading.value = true
  try {
    await game.init()
  } catch (e: unknown) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (isLoggedIn.value) {
    loadGame()
  }
})

onUnmounted(() => {
  game.disconnectWs()
})

const s = computed(() => game.state.value)
</script>

<template>
  <div v-if="s && !error" class="h-screen flex flex-col bg-[#F8F9FA] overflow-hidden">
    <GameTopBar :state="s" />

    <div class="flex flex-1 overflow-hidden">
      <GameLeftColumn :state="s" />
      <GameCenterColumn :state="s" />
      <GameRightColumn />
    </div>
  </div>

  <div v-else-if="error" class="h-screen flex items-center justify-center bg-[#F8F9FA]">
    <div class="text-center flex flex-col items-center gap-3">
      <p class="text-lg font-semibold text-[#1A1A1A]">
        Impossible de charger le jeu
      </p>
      <p class="text-sm text-[#6B7280]">
        {{ error }}
      </p>
      <button
        class="mt-2 px-6 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg text-sm font-medium transition-colors"
        @click="loadGame()"
      >
        Réessayer
      </button>
    </div>
  </div>

  <div v-else class="h-screen flex items-center justify-center bg-[#F8F9FA]">
    <p class="text-[#6B7280]">Chargement...</p>
  </div>
</template>

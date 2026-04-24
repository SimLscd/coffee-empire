<script setup lang="ts">
const { isLoggedIn, login, register } = useAuth()
const router = useRouter()

const isRegister = ref(false)
const username = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

watch(isLoggedIn, (v) => { if (v) router.push('/') }, { immediate: true })

async function submit() {
  error.value = ''
  loading.value = true
  try {
    if (isRegister.value) {
      await register(username.value, email.value, password.value)
    } else {
      await login(username.value, password.value)
    }
    router.push('/')
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
    <div class="bg-white rounded-2xl shadow-sm p-8 w-full max-w-sm">
      <h1 class="text-2xl font-bold text-[#1A1A1A] mb-1">
        Coffee Empire
      </h1>
      <p class="text-sm text-[#6B7280] mb-6">
        {{ isRegister ? 'Créer un compte' : 'Se connecter' }}
      </p>

      <form class="flex flex-col gap-3" @submit.prevent="submit">
        <UInput v-model="username" placeholder="Nom d'utilisateur" size="lg" />
        <UInput v-if="isRegister" v-model="email" type="email" placeholder="Email" size="lg" />
        <UInput v-model="password" type="password" placeholder="Mot de passe" size="lg" />

        <p v-if="error" class="text-sm text-red-500">
          {{ error }}
        </p>

        <UButton type="submit" :loading="loading" block size="lg" class="mt-2">
          {{ isRegister ? 'Créer un compte' : 'Se connecter' }}
        </UButton>
      </form>

      <button
        class="mt-4 text-sm text-[#2563EB] hover:underline w-full text-center"
        @click="isRegister = !isRegister"
      >
        {{ isRegister ? 'Déjà un compte ? Se connecter' : 'Pas de compte ? S\'inscrire' }}
      </button>
    </div>
  </div>
</template>

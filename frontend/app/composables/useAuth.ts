interface AuthResponse {
  access_token: string
  player: { id: number; username: string }
}

export function useAuth() {
  const token = useCookie('token', { maxAge: 60 * 60 * 24 * 7 })
  const player = useState<{ id: number; username: string } | null>('player', () => null)
  const { post } = useApi()

  const isLoggedIn = computed(() => !!token.value)

  async function register(username: string, email: string, password: string) {
    const data = await post<AuthResponse>('/auth/register', { username, email, password })
    token.value = data.access_token
    player.value = data.player
  }

  async function login(username: string, password: string) {
    const data = await post<AuthResponse>('/auth/login', { username, password })
    token.value = data.access_token
    player.value = data.player
  }

  function logout() {
    token.value = null
    player.value = null
  }

  return { token, player, isLoggedIn, register, login, logout }
}

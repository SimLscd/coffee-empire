import type { Socket } from 'socket.io-client'

export interface GameState {
  id: number
  money: number
  totalCoffeesProduced: number
  coffeesInStock: number
  totalCoffeesSold: number
  beansStock: number
  beansCapacity: number
  beansPerCoffee: number
  cupPrice: number
  demandBase: number
  demand: number
  marketingLevel: number
  clickPower: number
  productionPerSec: number
  phase: number
  shopsCount: number
  autoBuyEnabled: boolean
  autoBuyThreshold: number
  baristaCount: number
  nextBaristaCost: number
  nextMarketingCost: number
  nextShopCost: number | null
  purchasedUpgrades: number[]
  victory: boolean
  beanPrice: number
}

export interface GameEvent {
  id: number
  category: 'market' | 'system'
  triggerType: string
  title: string | null
  content: string
  priceMultiplier: number | null
  duration: number
  expiresAt: string
  createdAt: string
}

export interface Upgrade {
  id: number
  name: string
  slug: string
  category: string
  description: string
  cost: number
  isHidden: boolean
  phase: number
  purchased: boolean
  unlockable: boolean
}

// Module-level singletons — shared across all useGame() calls
let socket: Socket | null = null
let expirationInterval: ReturnType<typeof setInterval> | null = null

export function useGame() {
  const config = useRuntimeConfig()
  const { get, post } = useApi()
  const token = useCookie('token')

  const state = useState<GameState | null>('gameState', () => null)
  const events = useState<GameEvent[]>('gameEvents', () => [])
  const upgrades = useState<Upgrade[]>('gameUpgrades', () => [])
  const marketHistory = useState<{ price: number; time: string }[]>('marketHistory', () => [])

  async function init() {
    state.value = await get<GameState>('/game/state')
    events.value = await get<GameEvent[]>('/events')
    upgrades.value = await get<Upgrade[]>('/upgrades')
    marketHistory.value = await get<{ price: number; time: string }[]>('/market/history')
    connectWs()
    startExpirationCheck()
  }

  function startExpirationCheck() {
    if (expirationInterval) return
    expirationInterval = setInterval(() => {
      const now = new Date()
      events.value = events.value.filter(e => new Date(e.expiresAt) > now)
    }, 5000)
  }

  async function connectWs() {
    if (!import.meta.client) return
    if (socket?.connected) return

    // Dynamic import to avoid SSR crash
    const { io } = await import('socket.io-client')

    socket = io(config.public.wsBase as string, {
      auth: { token: token.value }
    })

    socket.on('game:tick', (data: GameState) => {
      state.value = data
    })

    socket.on('game:event', (event: GameEvent) => {
      events.value = [event, ...events.value].slice(0, 30)
    })
  }

  function disconnectWs() {
    socket?.disconnect()
    socket = null
    if (expirationInterval) {
      clearInterval(expirationInterval)
      expirationInterval = null
    }
  }

  async function click() {
    state.value = await post<GameState>('/game/click')
  }

  async function setPrice(price: number) {
    state.value = await post<GameState>('/game/set-price', { price })
  }

  async function buyBeans(amount: number) {
    state.value = await post<GameState>('/game/buy-beans', { amount })
  }

  async function hireBarista() {
    state.value = await post<GameState>('/game/hire-barista')
  }

  async function investMarketing() {
    state.value = await post<GameState>('/game/invest-marketing')
  }

  async function buyShop() {
    state.value = await post<GameState>('/game/buy-shop')
  }

  async function toggleAutoBuy() {
    state.value = await post<GameState>('/game/toggle-autobuy')
  }

  async function purchaseUpgrade(upgradeId: number) {
    await post('/upgrades/' + upgradeId + '/buy')
    state.value = await get<GameState>('/game/state')
    upgrades.value = await get<Upgrade[]>('/upgrades')
  }

  async function refreshUpgrades() {
    upgrades.value = await get<Upgrade[]>('/upgrades')
  }

  return {
    state,
    events,
    upgrades,
    marketHistory,
    init,
    disconnectWs,
    click,
    setPrice,
    buyBeans,
    hireBarista,
    investMarketing,
    buyShop,
    toggleAutoBuy,
    purchaseUpgrade,
    refreshUpgrades
  }
}

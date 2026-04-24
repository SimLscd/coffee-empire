export const GAME = {
  TICK_INTERVAL_MS: 1000,

  // Initial values
  STARTING_MONEY: 10,
  STARTING_BEANS: 500,
  STARTING_BEANS_CAPACITY: 500,
  STARTING_CUP_PRICE: 2.5,
  STARTING_DEMAND: 50,
  BEANS_PER_COFFEE: 10, // grams

  // Barista
  BARISTA_BASE_COST: 50,
  BARISTA_COST_MULTIPLIER: 1.15,
  BARISTA_SPEED: 1, // coffees per second

  // Marketing
  MARKETING_BASE_COST: 100,
  MARKETING_COST_MULTIPLIER: 2,
  MARKETING_DEMAND_BONUS: 15, // +15% demand per level

  // Beans market
  BEAN_LOT_SIZE: 500, // grams per purchase
  BEAN_BASE_PRICE: 15, // € per 500g
  BEAN_PRICE_VOLATILITY: 0.05, // 5% max change per tick
  BEAN_PRICE_MIN: 5,
  BEAN_PRICE_MAX: 40,

  // Sales
  SALES_BASE_RATE: 5, // max coffees sold per second at 100% demand with 1 shop

  // Demand formula
  DEMAND_OPTIMAL_PRICE: 2.5,
  DEMAND_PRICE_SENSITIVITY: 8, // higher = more sensitive to price

  // Phase thresholds
  PHASE_2_THRESHOLD: 500, // total coffees sold
  PHASE_3_THRESHOLD: 10000, // total coffees sold

  // Shops (Phase 3)
  SHOP_BASE_COST: 25000,
  SHOP_COST_MULTIPLIER: 2.5,
  SHOP_SALES_MULTIPLIER: 2, // each shop doubles sales capacity

  // Market events
  MARKET_EVENT_COOLDOWN_MIN: 45, // seconds between market events
  MARKET_EVENT_COOLDOWN_MAX: 90,
  MARKET_EVENT_DURATION_MIN: 30, // seconds an event lasts
  MARKET_EVENT_DURATION_MAX: 60,
  MARKET_EVENT_PRICE_HAUSSE_MIN: 1.3,
  MARKET_EVENT_PRICE_HAUSSE_MAX: 2.0,
  MARKET_EVENT_PRICE_BAISSE_MIN: 0.4,
  MARKET_EVENT_PRICE_BAISSE_MAX: 0.8,

  // System notifications
  SYSTEM_EVENT_DURATION: 45, // seconds before system notification expires

  // Victory
  VICTORY_SHOPS: 10,

  // Barista names
  BARISTA_NAMES: [
    'Marco', 'Sophie', 'Kenji', 'Luna', 'Diego',
    'Aria', 'Théo', 'Yuki', 'Noa', 'Léa',
    'Hugo', 'Mia', 'Samir', 'Chloe', 'Axel',
    'Emma', 'Ravi', 'Zoé', 'Lucas', 'Jade',
  ],
} as const;

# Coffee Empire — Documentation Technique

## Vue d'ensemble

Coffee Empire est un idle/incremental game jouable dans le navigateur. Le joueur gère un empire du café : il produit des tasses, ajuste les prix, embauche des baristas, achète des grains sur un marché fluctuant influencé par une IA (Ollama), et débloque des améliorations à travers 3 phases de progression.

```
┌──────────────┐       REST + WebSocket       ┌──────────────┐
│   Frontend   │ ◄──────────────────────────► │   Backend    │
│   Nuxt 3     │    localhost:3000 → :3001    │   NestJS     │
│   Nuxt UI    │                              │   TypeORM    │
│   Socket.io  │                              │   Socket.io  │
└──────────────┘                              └──────┬───────┘
                                                     │
                              ┌───────────────┐      │      ┌──────────┐
                              │  PostgreSQL   │◄─────┘─────►│  Ollama  │
                              │  coffee_empire│             │ llama3.2 │
                              └───────────────┘             └──────────┘
```

---

## 1. Base de données — Ce qu'on stocke

### Schéma relationnel

```
players ──1:n──► games ──1:n──► baristas
                   │
                   ├──1:n──► market_ticks
                   ├──1:n──► narrative_events
                   └──n:n──► upgrades  (via games_unlock_upgrades)
```

### Tables

**players** — Comptes utilisateurs
- `id`, `username` (unique), `email` (unique), `password` (hash bcrypt), `created_at`

**games** — État de chaque partie (1 joueur = n parties possibles)
- Ressources : `money`, `beans_stock`, `coffees_in_stock`
- Compteurs : `total_coffees_produced`, `total_coffees_sold`
- Paramètres : `cup_price`, `demand_base`, `marketing_level`, `click_power`, `beans_per_coffee`
- Production : `production_per_sec` (calculé depuis les baristas)
- Progression : `phase` (1/2/3), `shops_count`
- Auto-achat : `auto_buy_enabled`, `auto_buy_threshold`
- Timing : `last_tick_at`, `updated_at`
- FK : `player_id` → players

**baristas** — Baristas embauchés par partie
- `id`, `name`, `speed` (cafés/sec), `hired_at`
- FK : `game_id` → games

**upgrades** — Catalogue d'améliorations (données de référence, seedées au démarrage)
- `name`, `slug`, `category`, `description`
- `effect_type` : type d'effet (`barista_speed`, `beans_reduction`, `bean_discount`, `demand_bonus`, `auto_buy`, `ui_revenue_tracker`)
- `effect_value` : multiplicateur associé
- `cost`, `phase` (2 ou 3)
- `unlock_condition_type` + `unlock_condition_value` : condition pour débloquer

**games_unlock_upgrades** — Table de liaison (n:n) entre parties et upgrades achetés
- Clé primaire composée : (`game_id`, `upgrade_id`), `purchased_at`

**market_ticks** — Historique du prix des grains (1 entrée par seconde par partie)
- `bean_price`, `created_at`
- Nettoyage auto : max 300 ticks conservés par partie

**narrative_events** — Événements générés (IA ou système)
- `category` : `'market'` (généré par Ollama, impacte le prix) ou `'system'` (milestones, alertes)
- `title`, `content` : texte affiché au joueur
- `price_multiplier` : impact sur le prix des grains (null pour les system events)
- `duration`, `expires_at` : durée de vie, expiration automatique

---

## 2. Tick Engine — Le cœur du jeu

Le serveur simule le jeu en ticks de 1 seconde. Seules les parties des joueurs connectés via WebSocket sont traitées.

```
Chaque seconde :
│
├─ 1. PRODUCTION (baristas)
│     cafés_produits = nb_baristas × vitesse × multiplicateur_upgrades × elapsed
│     grains_consommés = cafés_produits × grains_par_café × réduction_upgrades
│     Si pas assez de grains → production limitée
│
├─ 2. VENTES
│     demande = (demande_base + bonus_marketing + bonus_upgrades) × facteur_prix
│     ventes/sec = (demande / 100) × 5 × nb_boutiques × multiplicateur_upgrades
│     revenus = ventes × prix_tasse
│
├─ 3. AUTO-ACHAT GRAINS (si activé)
│     Si stock < seuil → achète 500g automatiquement
│
├─ 4. CHANGEMENT DE PHASE
│     500 cafés vendus → Phase 2 (projets)
│     10 000 cafés vendus → Phase 3 (expansion)
│
├─ 5. FLUCTUATION PRIX GRAINS
│     Si événement marché actif → prix = base × multiplicateur ± 3% bruit
│     Sinon → random walk + retour vers la moyenne
│
├─ 6. ÉVÉNEMENT MARCHÉ IA (toutes les 45-90s)
│     Appel Ollama → génère titre + description + effet (hausse/baisse)
│     Multiplicateur prix : ×0.4–0.8 (baisse) ou ×1.3–2.0 (hausse)
│     Durée : 30-60 secondes
│
├─ 7. ÉVÉNEMENTS SYSTÈME
│     Paliers : 100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000
│     Changement de phase, pénurie de grains (<20g)
│
└─ 8. BROADCAST WebSocket
      → game:tick (état complet)
      → game:event (si nouvel événement)
```

### Protection contre les race conditions

Toutes les mutations utilisent des **expressions SQL atomiques** :
```sql
UPDATE games SET money = money - 50, beans_stock = beans_stock + 500 WHERE id = ?
```
Pas de read-modify-write côté application. Les opérations critiques (embauche, achat upgrade) sont dans des transactions.

---

## 3. WebSocket — Temps réel

Protocole : Socket.io. Authentification par JWT au handshake.

| Événement | Direction | Contenu |
|-----------|-----------|---------|
| `game:tick` | Serveur → Client | État complet de la partie (chaque seconde) |
| `game:event` | Serveur → Client | Nouvel événement (marché ou système) |

Le tick engine ne traite que les parties des joueurs ayant un socket actif (`getConnectedPlayerIds()`). Un joueur déconnecté ne consomme aucune ressource serveur.

---

## 4. Agent IA — Ollama

### Fonctionnement

Le `MarketEventService` appelle Ollama (`llama3.2`) via HTTP pour générer des événements marché qui impactent réellement le prix des grains.

```
Backend                         Ollama (localhost:11434)
   │                                  │
   │  POST /api/generate              │
   │  prompt: "Génère un événement    │
   │  marché café en JSON..."         │
   │ ─────────────────────────────►   │
   │                                  │
   │  { "title": "Sécheresse",       │
   │    "content": "Les récoltes...", │
   │    "effect": "hausse" }          │
   │ ◄─────────────────────────────   │
   │                                  │
   │  → Calcule multiplicateur (×1.7) │
   │  → Sauvegarde en DB              │
   │  → Broadcast WebSocket           │
   │  → MarketService applique ×1.7   │
```

### Fallback

Si Ollama est indisponible, 12 événements prédéfinis (6 hausse, 6 baisse) sont choisis aléatoirement. Le jeu fonctionne sans IA installée.

### Impact sur le gameplay

Pendant un événement marché actif :
- Le prix des grains est piloté par `prix_base × multiplicateur ± 3%`
- Le joueur voit l'événement dans le panneau droit avec un timer
- Quand l'événement expire, le prix revient progressivement à la normale (mean reversion accélérée à 15% quand l'écart dépasse 20%)

---

## 5. API REST — Endpoints

### Authentification
| Route | Description |
|-------|-------------|
| `POST /api/auth/register` | Créer un compte (username, email, password) |
| `POST /api/auth/login` | Se connecter → retourne JWT |

### Jeu (protégé JWT)
| Route | Description |
|-------|-------------|
| `GET /api/game/state` | État complet de la partie |
| `POST /api/game/click` | Préparer un café manuellement |
| `POST /api/game/set-price` | Changer le prix de la tasse |
| `POST /api/game/buy-beans` | Acheter des grains (par lots de 500g) |
| `POST /api/game/hire-barista` | Embaucher un barista |
| `POST /api/game/invest-marketing` | Monter le niveau marketing |
| `POST /api/game/buy-shop` | Ouvrir une nouvelle boutique (Phase 3) |
| `POST /api/game/toggle-autobuy` | Activer/désactiver l'achat auto de grains |
| `GET /api/upgrades` | Liste des upgrades disponibles |
| `POST /api/upgrades/:id/buy` | Acheter un upgrade |
| `GET /api/market/history` | Historique des prix (60 derniers) |
| `GET /api/events` | Événements actifs (non expirés) |

---

## 6. Frontend — Architecture

### Stack
- **Nuxt 3** (SSR + Vue 3)
- **Nuxt UI v3** (composants, Tailwind CSS v4)
- **Socket.io-client** (temps réel)

### Composables (state management sans Pinia)

| Composable | Rôle |
|-----------|------|
| `useApi()` | Couche HTTP avec auth JWT auto, gestion 401, parsing JSON safe |
| `useAuth()` | Login/Register/Logout, token en cookie (7j), état `isLoggedIn` |
| `useGame()` | État global du jeu (useState), connexion WebSocket, actions, expiration auto des events |

Le socket et l'intervalle d'expiration sont des **singletons module-level** pour éviter les fuites mémoire.

### Composants

```
index.vue (page jeu)
├── GameTopBar         — Logo, compteur cafés, argent, €/s (si upgrade)
├── GameLeftColumn     — Bouton clic, ventes/prix, marketing, grains, baristas
├── GameCenterColumn   — Projets (Phase 2), Expansion (Phase 3), Victoire
└── GameRightColumn    — Panneau split en 2 sections :
    ├── GameMarketEvent    — Événement marché actif (IA) avec timer
    └── GameNotification   — Notifications système (expirent après 45s)
```

---

## 7. Formules de gameplay

### Demande
```
priceFactor = max(0, 1 - (prix - 2.50) / 8)
demande = (50 + 15 × (marketing_level - 1) + bonus_upgrades) × priceFactor
```
La demande peut dépasser 100% si le prix est inférieur au prix optimal (2.50€).

### Coûts croissants
```
barista    = 50 × 1.15^n
marketing  = 100 × 2^(level-1)
boutique   = 25 000 × 2.5^(n-1)
```

### Ventes par seconde
```
ventes/sec = (demande / 100) × 5 × nb_boutiques × multiplicateur_upgrades
```

---

## 8. Progression

| Phase | Seuil | Ce qui se débloque |
|-------|-------|--------------------|
| 1 | Début | Clic manuel, baristas, grains, prix, marketing |
| 2 | 500 cafés vendus | 7 upgrades (amélioration baristas, grains, demande, auto-achat) |
| 3 | 10 000 cafés vendus | Boutiques + 4 upgrades avancées |

**Victoire** : ouvrir 10 boutiques.

---

## 9. Structure du projet

```
idle-coffee-empire/
├── backend/                    NestJS + TypeORM + Socket.io
│   └── src/
│       ├── auth/               Authentification JWT + bcrypt
│       ├── game/               Game logic, tick engine, WebSocket gateway
│       ├── market/             Fluctuation prix grains
│       ├── upgrade/            Catalogue + achat upgrades
│       ├── event/              Événements système + marché (Ollama)
│       └── entities/           Entities TypeORM (7 tables)
│
├── frontend/                   Nuxt 3 + Nuxt UI + Socket.io-client
│   └── app/
│       ├── composables/        useApi, useAuth, useGame
│       ├── components/         7 composants Game*
│       └── pages/              index (jeu) + login
│
├── CONCEPT.md                  Document de conception du jeu
├── DATABASE.md                 MCD, MLD, MPD (Merise)
├── MOCKUP_PROMPT.md            Prompt pour maquette UI
└── ARCHITECTURE.md             Ce fichier
```

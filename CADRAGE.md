# Document de Cadrage — Idle Coffee Empire

- **Module :** Développement d'application front/back
- **Étudiant :** LASCAUD Simon — M2 Dev Ynov
- **Date de rendu :** 24/04/2026
- **Dépôt GitHub :** https://github.com/SimLscd/coffee-empire.git

---

## 1. Brief Projet

### 1.1 Présentation générale

- **Nom du projet :** Idle Coffee Empire
- **Description courte :** Idle/incremental game jouable dans le navigateur où le joueur bâtit un empire du café. Il produit des tasses, ajuste son prix, embauche des baristas, achète des grains sur un marché fluctuant piloté par une IA, et débloque des améliorations à travers 3 phases de progression. L'objectif final : ouvrir 10 boutiques pour remporter la partie.
- **Problème résolu :** Proposer une expérience de jeu narrative et dynamique dans un genre souvent répétitif. L'intégration d'une IA générative donne vie au marché avec des événements uniques (sécheresses, tendances, crises) qui cassent la monotonie des idle games classiques et rendent chaque partie différente.
- **Public cible :** Joueurs occasionnels amateurs de jeux de gestion/idle (type Cookie Clicker, AdVenture Capitalist), joueurs web cherchant une expérience légère et rejouable, adultes 18-35 ans.

### 1.2 Arborescence

```
Landing (/)
│
├── /login              Connexion
├── /register           Inscription
│
└── /game (protégé JWT) Écran de jeu principal (SPA temps réel)
    │
    ├── Top Bar         Logo · compteur cafés · argent · revenus/sec
    │
    ├── Colonne gauche  Production & Opérations
    │   ├── Clic manuel (préparation café)
    │   ├── Ventes & prix de la tasse
    │   ├── Marketing (niveaux)
    │   ├── Stock de grains + achat (manuel / auto)
    │   └── Liste des baristas (embauche)
    │
    ├── Colonne centrale  Progression
    │   ├── Phase 2 — Projets (7 upgrades)
    │   ├── Phase 3 — Expansion (boutiques + 4 upgrades)
    │   └── Écran de victoire (10 boutiques)
    │
    └── Colonne droite  Événements
        ├── Événement marché actif (IA) + timer
        └── Notifications système (paliers, alertes)
```

### 1.3 Wireframes

Les maquettes complètes sont disponibles dans le fichier `maquette.pen` à la racine du dépôt (éditeur Pencil). Les écrans maquettés :

| Écran | Rôle |
|-------|------|
| Landing | Présentation du jeu, CTA connexion/inscription |
| Login / Register | Formulaire auth (username, email, password) |
| Game — vue principale | Layout 3 colonnes temps réel (cf. arborescence) |
| Panneau événement IA | Bandeau événement marché avec effet prix et timer |
| Écran Phase 2 / Phase 3 | Grille d'upgrades débloquées par seuil |
| Écran de victoire | Récapitulatif de partie (10 boutiques ouvertes) |

> Outil utilisé : **Pencil** (format `.pen` chiffré). Export visuel fourni en annexe si nécessaire.

### 1.4 Liste des fonctionnalités

| Priorité | Fonctionnalité | Description | Rôle |
|----------|----------------|-------------|------|
| 🔴 Must have | Inscription / Connexion | Création de compte, login JWT, password bcrypt | Tous |
| 🔴 Must have | Tick engine temps réel | Simulation serveur de 1 tick/sec (production, ventes, coûts) | Système |
| 🔴 Must have | Production par clic | Préparation manuelle d'un café à chaque clic | Joueur |
| 🔴 Must have | Embauche de baristas | Achat de baristas à coût croissant, production passive | Joueur |
| 🔴 Must have | Gestion du prix de la tasse | Curseur impactant la demande via formule `priceFactor` | Joueur |
| 🔴 Must have | Marketing | Niveaux à coût doublé, augmentent la demande de base | Joueur |
| 🔴 Must have | Achat de grains | Achat par lots de 500 g au prix spot du marché | Joueur |
| 🔴 Must have | Marché du grain fluctuant | Random walk + retour à la moyenne, historique 300 ticks | Système |
| 🔴 Must have | Événements marché IA (Ollama) | Génération narrative toutes les 45-90 s, impact réel sur le prix | Système / IA |
| 🔴 Must have | WebSocket push état | `game:tick` et `game:event` via Socket.io | Système |
| 🔴 Must have | Phase 2 — Projets | 7 upgrades déblocables après 500 cafés vendus | Joueur |
| 🔴 Must have | Phase 3 — Expansion | Boutiques + 4 upgrades après 10 000 cafés vendus | Joueur |
| 🔴 Must have | Condition de victoire | Ouvrir 10 boutiques | Joueur |
| 🟡 Should have | Auto-achat des grains | Seuil configurable de rachat automatique | Joueur |
| 🟡 Should have | Notifications système | Paliers 100 / 500 / 1k / 2.5k / 5k / 10k / etc. | Système |
| 🟡 Should have | Graphique historique prix grains | Courbe des 60 derniers ticks | Joueur |
| 🟡 Should have | Persistance de la partie | Reprise de l'état au reconnect | Système |
| 🟡 Should have | Tracker €/s | Affichage des revenus par seconde (via upgrade) | Joueur |
| 🟢 Nice to have | Classement multi-joueurs | Leaderboard total cafés vendus | Joueur |
| 🟢 Nice to have | Succès / achievements | Badges débloquables | Joueur |
| 🟢 Nice to have | Skins de boutique | Personnalisation visuelle cosmétique | Joueur |
| 🟢 Nice to have | Mode prestige | Reset avec bonus permanents | Joueur |
| 🟢 Nice to have | Export de partie (JSON) | Sauvegarde locale téléchargeable | Joueur |

---

## 2. Modélisation de la base de données

> Détail complet disponible dans [DATABASE.md](DATABASE.md) (MCD, MLD, MPD selon Merise).

### 2.1 MCD — Modèle Conceptuel de Données

**Entités :** Joueur, Partie, Barista, Amelioration, Cours du Grain, Evenement.

**Associations et cardinalités :**

| Entité A | Association | Entité B | Cardinalités |
|----------|-------------|----------|--------------|
| Joueur | Lancer | Partie | 1,1 — 0,n |
| Partie | Employer | Barista | 0,n — 1,1 |
| Partie | Debloquer (date_achat) | Amelioration | 0,n — 0,n |
| Partie | Enregistrer | Cours du Grain | 0,n — 1,1 |
| Partie | Generer | Evenement | 0,n — 1,1 |

```
                                ┌──────────┐
                                │  Joueur  │
                                └────┬─────┘
                                     │ 1,1  Lancer  0,n
                                ┌────┴─────┐
             ┌──────────────────┤  Partie  ├──────────────────┐
             │ Employer         └──┬────┬──┘        Generer   │
             │ 0,n–1,1    Debloquer│    │Enregistrer 0,n–1,1  │
        ┌────┴─────┐     0,n–0,n   │    │0,n–1,1       ┌──────┴─────┐
        │ Barista  │          ┌────┴─┐ ┌┴──────────┐   │ Evenement  │
        └──────────┘          │Upgrd │ │Cours Grain│   └────────────┘
                              └──────┘ └───────────┘
```

### 2.2 MLD — Modèle Logique de Données

```
players(id, username, email, password, created_at)

games(id, money, total_coffees_produced, coffees_in_stock,
      total_coffees_sold, beans_stock, beans_capacity,
      cup_price, demand_base, marketing_level, click_power,
      production_per_sec, phase, shops_count,
      auto_buy_enabled, auto_buy_threshold,
      last_tick_at, updated_at, #player_id)

baristas(id, name, type, speed, hired_at, #game_id)

upgrades(id, name, slug, category, description,
         effect_type, effect_value, cost, phase,
         unlock_condition_type, unlock_condition_value)

games_unlock_upgrades(#game_id, #upgrade_id, purchased_at)

market_ticks(id, bean_price, created_at, #game_id)

narrative_events(id, category, title, content,
                 price_multiplier, duration, expires_at,
                 created_at, #game_id)
```

- **Soulignés** = clé primaire
- `#` = clé étrangère
- `games_unlock_upgrades` : clé primaire composée (`game_id`, `upgrade_id`)

### 2.3 MPD — Modèle Physique de Données (PostgreSQL)

```sql
-- ============================================
-- MPD — Idle Coffee Empire
-- SGBD : PostgreSQL 16
-- ============================================

CREATE TABLE players (
    id          SERIAL       PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE games (
    id                      SERIAL         PRIMARY KEY,
    money                   NUMERIC(12,2)  NOT NULL DEFAULT 0.00,
    total_coffees_produced  BIGINT         NOT NULL DEFAULT 0,
    coffees_in_stock        INTEGER        NOT NULL DEFAULT 0,
    total_coffees_sold      BIGINT         NOT NULL DEFAULT 0,
    beans_stock             NUMERIC(10,2)  NOT NULL DEFAULT 0.00,
    beans_capacity          NUMERIC(10,2)  NOT NULL DEFAULT 500.00,
    cup_price               NUMERIC(6,2)   NOT NULL DEFAULT 2.50,
    demand_base             NUMERIC(5,2)   NOT NULL DEFAULT 50.00,
    marketing_level         INTEGER        NOT NULL DEFAULT 0,
    click_power             INTEGER        NOT NULL DEFAULT 1,
    production_per_sec      NUMERIC(8,2)   NOT NULL DEFAULT 0.00,
    phase                   SMALLINT       NOT NULL DEFAULT 1,
    shops_count             INTEGER        NOT NULL DEFAULT 1,
    auto_buy_enabled        BOOLEAN        NOT NULL DEFAULT FALSE,
    auto_buy_threshold      NUMERIC(10,2)  NOT NULL DEFAULT 100.00,
    last_tick_at            TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    player_id               INTEGER        NOT NULL,

    CONSTRAINT fk_games_player
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
);

CREATE TABLE baristas (
    id        SERIAL        PRIMARY KEY,
    name      VARCHAR(100)  NOT NULL,
    type      VARCHAR(20)   NOT NULL DEFAULT 'normal',
    speed     NUMERIC(6,2)  NOT NULL DEFAULT 1.00,
    hired_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    game_id   INTEGER       NOT NULL,

    CONSTRAINT fk_baristas_game
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE TABLE upgrades (
    id                      SERIAL         PRIMARY KEY,
    name                    VARCHAR(100)   NOT NULL,
    slug                    VARCHAR(100)   NOT NULL UNIQUE,
    category                VARCHAR(30)    NOT NULL,
    description             TEXT           NOT NULL,
    effect_type             VARCHAR(50)    NOT NULL,
    effect_value            NUMERIC(10,2)  NOT NULL,
    cost                    NUMERIC(12,2)  NOT NULL,
    phase                   SMALLINT       NOT NULL DEFAULT 2,
    unlock_condition_type   VARCHAR(50),
    unlock_condition_value  NUMERIC(12,2)
);

CREATE TABLE games_unlock_upgrades (
    game_id       INTEGER   NOT NULL,
    upgrade_id    INTEGER   NOT NULL,
    purchased_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_games_unlock_upgrades
        PRIMARY KEY (game_id, upgrade_id),
    CONSTRAINT fk_guu_game
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
    CONSTRAINT fk_guu_upgrade
        FOREIGN KEY (upgrade_id) REFERENCES upgrades(id) ON DELETE CASCADE
);

CREATE TABLE market_ticks (
    id          SERIAL        PRIMARY KEY,
    bean_price  NUMERIC(6,2)  NOT NULL,
    created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    game_id     INTEGER       NOT NULL,

    CONSTRAINT fk_market_ticks_game
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE TABLE narrative_events (
    id                SERIAL        PRIMARY KEY,
    category          VARCHAR(20)   NOT NULL,
    title             VARCHAR(200)  NOT NULL,
    content           TEXT          NOT NULL,
    price_multiplier  NUMERIC(4,2),
    duration          INTEGER,
    expires_at        TIMESTAMP,
    created_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    game_id           INTEGER       NOT NULL,

    CONSTRAINT fk_narrative_events_game
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- Index de performance
CREATE INDEX idx_games_player_id          ON games(player_id);
CREATE INDEX idx_baristas_game_id         ON baristas(game_id);
CREATE INDEX idx_market_ticks_game_id     ON market_ticks(game_id);
CREATE INDEX idx_market_ticks_created_at  ON market_ticks(created_at);
CREATE INDEX idx_narrative_events_game_id ON narrative_events(game_id);
CREATE INDEX idx_narrative_events_expires ON narrative_events(expires_at);
```

---

## 3. Stack Technique

### 3.1 Frontend

| Élément | Choix | Justification |
|---------|-------|---------------|
| Framework | **Nuxt 3** (Vue 3) | SSR out-of-the-box pour un bon SEO landing, routing file-based, DX excellent, écosystème mature. Alternative à Next.js côté Vue avec meilleure ergonomie. |
| Langage | **TypeScript** | Typage fort sur un projet temps réel où les payloads WebSocket/REST sont critiques. Refactor sûr, auto-complétion. |
| UI | **Nuxt UI v3** + **Tailwind CSS v4** | Composants prêts à l'emploi (modales, toasts, buttons) cohérents avec l'écosystème Nuxt. Tailwind pour un design system léger sans CSS custom qui dérive. |
| Routage | **Nuxt file-based** | Intégré au framework — aucun routeur tiers, simplicité maximale pour une SPA 3 écrans. |
| State | **Composables + `useState`** | État global simple (auth, game) sans dépendance type Pinia. Moins de boilerplate, suffisant pour la taille du projet. |
| Temps réel | **socket.io-client** | Cohérence avec le backend, reconnexion automatique, fallback HTTP long-polling si WebSocket bloqué. |

### 3.2 Backend

| Élément | Choix | Justification |
|---------|-------|---------------|
| Runtime / Framework | **Node.js + NestJS 11** | Architecture modulaire (modules/providers/controllers) idéale pour séparer Auth, Game, Market, Upgrade, Event. DI native, décorateurs explicites, testabilité élevée. |
| Langage | **TypeScript** | Mêmes types partagés entre front et back, sérialisation DTO cohérente, validation `class-validator`. |
| Authentification | **JWT (Passport)** + **bcrypt** | Stateless = scaling horizontal facile. Bcrypt pour le hash de password (cost 10). JWT transmis via cookie 7 jours + handshake WebSocket. |
| ORM | **TypeORM 0.3** | Support natif des entités décorées, migrations, relations typées, intégration native NestJS. Permet les expressions SQL atomiques (`UPDATE ... SET money = money - 50`) critiques pour éviter les race conditions du tick engine. |
| Temps réel | **Socket.io (Nest Gateway)** | `@WebSocketGateway` intégré à NestJS, pas de duplication d'infra HTTP. Broadcast ciblé par socket ID pour ne simuler que les parties des joueurs connectés. |
| Validation | **class-validator** + **class-transformer** | Validation déclarative des DTO en entrée d'API, rejet automatique des payloads malformés. |

### 3.3 Base de données

| Élément | Choix | Justification |
|---------|-------|---------------|
| SGBD | **PostgreSQL 16** | Type `NUMERIC(p,s)` indispensable pour l'argent (pas de flottant imprécis). Transactions ACID garantissent la cohérence des achats (déduire argent ET ajouter upgrade atomiquement). Expressions SQL atomiques (`money = money - X`) pour le tick engine. Modèle intrinsèquement relationnel. |
| Hébergement | **Local Docker** en dev, **Railway** en prod | Docker local : reproductibilité environnement. Railway : provisioning PostgreSQL managé gratuit au démarrage, scaling possible. |

### 3.4 Agent IA

| Élément | Choix | Justification |
|---------|-------|---------------|
| Modèle | **Ollama — llama3.2 (3B)** | Self-hosted, 0 coût API, 0 fuite de données, latence faible (<2 s) en local. Suffisant pour générer un objet JSON court (titre + description + effet). Fallback 12 événements prédéfinis si Ollama down. |
| Intégration | Appel HTTP backend → `localhost:11434` | Découplé via `MarketEventService`, facilement remplaçable par OpenAI/Mistral si besoin (interface stable). |

### 3.5 Outils & infrastructure

| Élément | Choix |
|---------|-------|
| Versioning | Git + GitHub (dépôt à créer, cf. en-tête) |
| Déploiement front | Vercel / Nuxt Hub |
| Déploiement back | Railway ou VPS Docker |
| Gestion projet | GitHub Projects + issues |
| Docs | Markdown (`ARCHITECTURE.md`, `DATABASE.md`, `CADRAGE.md`) |
| Linting | ESLint + Prettier (back & front) |
| Tests | Jest (back) — pas de tests front au MVP |

---

## 4. Fonctionnalité IA — Événements marché générés par Ollama

### 4.1 Description

Toutes les **45 à 90 secondes**, le backend invoque un LLM pour générer un **événement de marché narratif** qui modifie **réellement** le prix des grains de café en jeu. L'événement comporte un titre, une description immersive (2-3 phrases), un effet (hausse ou baisse) et un multiplicateur calculé (`×0.4–0.8` pour une baisse, `×1.3–2.0` pour une hausse) appliqué pendant 30 à 60 secondes.

**Problème résolu pour l'utilisateur :** Les idle games souffrent de répétitivité. L'IA injecte de l'imprévu et de la narration — chaque partie raconte une histoire économique unique (sécheresse brésilienne, tendance TikTok du cappuccino, grève des dockers…). Le joueur doit réagir stratégiquement (acheter massivement avant la hausse, différer l'achat pendant la baisse).

**Moment d'intervention :** En continu pendant la partie, affiché dans la colonne droite avec un timer d'expiration. L'événement impacte immédiatement le calcul du prix spot à chaque tick.

### 4.2 Choix technique

- **Modèle :** `llama3.2` (3B paramètres) servi par **Ollama** en local (`http://localhost:11434`).
- **Architecture :** l'appel IA est **backend-only**. Le frontend ne parle jamais au modèle — il reçoit uniquement l'événement sérialisé via WebSocket (`game:event`) puis le lit en base via `GET /api/events`.
- **Entrée (prompt) :** un prompt structuré demandant un JSON strict :
  ```
  Génère un événement marché du café en JSON :
  { "title": "...", "content": "...", "effect": "hausse" | "baisse" }
  Le titre fait max 60 caractères. Le contenu 2-3 phrases.
  ```
- **Sortie :** JSON parsé côté `MarketEventService` → calcul du multiplicateur (aléatoire dans la fourchette associée à l'effet) → persistance dans `narrative_events` → broadcast Socket.io → application dans `MarketService.computeBeanPrice()`.
- **Fallback :** si Ollama est indisponible (timeout, erreur réseau), un pool de **12 événements prédéfinis** (6 hausses, 6 baisses) est tiré au sort. Le jeu reste 100 % jouable sans IA installée.
- **Coût :** zéro (self-hosted), pas de clé API, pas de quota.

### 4.3 Exemple concret

```json
// Généré par Ollama
{
  "title": "Sécheresse au Minas Gerais",
  "content": "Les plantations brésiliennes souffrent d'une sécheresse historique. Les cours de l'arabica s'envolent sur les marchés internationaux.",
  "effect": "hausse"
}

// → Multiplicateur calculé : ×1.72
// → Durée : 45 s
// → Prix spot du grain : base (0.50€/g) × 1.72 ± 3% bruit = ~0.86€/g
// → Affiché au joueur dans le panneau de droite avec compte à rebours
```

---

## 5. Annexes

- [ARCHITECTURE.md](ARCHITECTURE.md) — Architecture technique détaillée (tick engine, API REST, WebSocket, formules de gameplay)
- [DATABASE.md](DATABASE.md) — MCD/MLD/MPD complets avec diagrammes Merise


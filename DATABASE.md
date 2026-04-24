# Idle Coffee Empire — Modélisation de la Base de Données

## Pourquoi PostgreSQL ?

| Critère | PostgreSQL | MongoDB (NoSQL) |
|---------|-----------|-----------------|
| **Relations entre données** | Natif (jointures, clés étrangères) | Pas de jointures natives, dénormalisation |
| **Transactions ACID** | Oui — essentiel pour la cohérence du game state (acheter un upgrade = déduire l'argent ET ajouter l'upgrade en une seule transaction) | Transactions multi-documents limitées |
| **Précision numérique** | Type `NUMERIC` pour les calculs financiers (pas de flottants imprécis) | Flottants uniquement |
| **Schéma** | Fixe = intégrité garantie, moins de bugs | Flexible mais source d'incohérences |
| **Support NestJS** | Excellent (TypeORM, Prisma, MikroORM) | Correct (Mongoose) |
| **Temps réel** | `LISTEN/NOTIFY` natif pour notifier les changements | Change Streams (plus complexe) |
| **Coût** | Open source, gratuit | Open source, gratuit |

**Nos données sont intrinsèquement relationnelles** : un joueur possède des parties, une partie emploie des baristas, une partie débloque des améliorations. Le modèle relationnel est le choix naturel.

---

## 1. MCD — Modèle Conceptuel de Données

> Méthode Merise — Diagramme Entité-Associations (E-A)
> Indépendant de toute implémentation physique ou logicielle.

### 1.1 Entités

#### Joueur
```
┌─────────────────────────┐
│         Joueur          │
├─────────────────────────┤
│ identifiant (souligné)  │
│ nom_utilisateur         │
│ email                   │
│ mot_de_passe            │
│ date_creation           │
└─────────────────────────┘
```

#### Partie
```
┌─────────────────────────────┐
│           Partie            │
├─────────────────────────────┤
│ identifiant (souligné)      │
│ argent                      │
│ total_cafes_produits        │
│ cafes_en_stock              │
│ total_cafes_vendus          │
│ stock_grains                │
│ capacite_grains             │
│ prix_tasse                  │
│ demande_base                │
│ niveau_marketing            │
│ puissance_clic              │
│ production_par_seconde      │
│ dernier_tick                │
│ date_mise_a_jour            │
└─────────────────────────────┘
```

#### Barista
```
┌─────────────────────────┐
│        Barista          │
├─────────────────────────┤
│ identifiant (souligné)  │
│ nom                     │
│ type                    │
│ vitesse                 │
│ date_embauche           │
└─────────────────────────┘
```

#### Amelioration
```
┌──────────────────────────────┐
│        Amelioration          │
├──────────────────────────────┤
│ identifiant (souligné)       │
│ nom                          │
│ slug                         │
│ categorie                    │
│ description                  │
│ type_effet                   │
│ valeur_effet                 │
│ cout                         │
│ type_condition_deblocage     │
│ valeur_condition_deblocage   │
│ est_cache                    │
└──────────────────────────────┘
```

#### Cours du Grain
```
┌─────────────────────────┐
│     Cours du Grain      │
├─────────────────────────┤
│ identifiant (souligné)  │
│ prix                    │
│ date_creation           │
└─────────────────────────┘
```

#### Evenement
```
┌─────────────────────────────┐
│        Evenement            │
├─────────────────────────────┤
│ identifiant (souligné)      │
│ type_declencheur            │
│ valeur_declencheur          │
│ contenu                     │
│ date_creation               │
└─────────────────────────────┘
```

### 1.2 Relations et Cardinalités

#### Joueur — Lancer — Partie
```
                    1,1                    0,n
    ┌─────────┐ ──────── ╭──────────╮ ──────── ┌─────────┐
    │ Joueur  │          │  Lancer  │          │ Partie  │
    └─────────┘          ╰──────────╯          └─────────┘
```
- Un **Joueur** lance au moins **0** et au plus **n** Partie(s)
- Une **Partie** est lancée par au moins **1** et au plus **1** Joueur

→ Relation **1:n** (un joueur peut avoir plusieurs sauvegardes)

#### Partie — Employer — Barista
```
                    0,n                    1,1
    ┌─────────┐ ──────── ╭──────────╮ ──────── ┌──────────┐
    │ Partie  │          │ Employer │          │ Barista  │
    └─────────┘          ╰──────────╯          └──────────┘
```
- Une **Partie** emploie au moins **0** et au plus **n** Barista(s)
- Un **Barista** est employé par au moins **1** et au plus **1** Partie

→ Relation **1:n**

#### Partie — Debloquer — Amelioration
```
                    0,n                    0,n
    ┌─────────┐ ──────── ╭───────────╮ ──────── ┌──────────────┐
    │ Partie  │          │ Debloquer │          │ Amelioration │
    └─────────┘          ╰───────────╯          └──────────────┘
                          date_achat
```
- Une **Partie** débloque au moins **0** et au plus **n** Amelioration(s)
- Une **Amelioration** est débloquée par au moins **0** et au plus **n** Partie(s)

→ Relation **n:n** avec propriété additionnelle `date_achat` sur l'entité relationnelle

#### Partie — Enregistrer — Cours du Grain
```
                    0,n                    1,1
    ┌─────────┐ ──────── ╭─────────────╮ ──────── ┌────────────────┐
    │ Partie  │          │ Enregistrer │          │ Cours du Grain │
    └─────────┘          ╰─────────────╯          └────────────────┘
```
- Une **Partie** enregistre au moins **0** et au plus **n** Cours du Grain
- Un **Cours du Grain** est enregistré par au moins **1** et au plus **1** Partie

→ Relation **1:n**

#### Partie — Generer — Evenement
```
                    0,n                    1,1
    ┌─────────┐ ──────── ╭──────────╮ ──────── ┌────────────┐
    │ Partie  │          │ Generer  │          │ Evenement  │
    └─────────┘          ╰──────────╯          └────────────┘
```
- Une **Partie** génère au moins **0** et au plus **n** Evenement(s)
- Un **Evenement** est généré par au moins **1** et au plus **1** Partie

→ Relation **1:n**

### 1.3 Diagramme MCD complet (vue d'ensemble)

```
                                ┌──────────┐
                                │  Joueur  │
                                └────┬─────┘
                                     │ 0,n
                               ╭─────┴─────╮
                               │   Lancer  │
                               ╰─────┬─────╯
                                     │ 1,1
                                ┌────┴─────┐
             ┌──────────────────┤  Partie  ├──────────────────┐
             │                  └──┬────┬──┘                  │
             │ 0,n            0,n  │    │  0,n                │ 0,n
        ╭────┴─────╮    ╭─────────┴╮  ╭┴──────────╮    ╭─────┴─────╮
        │ Employer │    │ Debloquer│  │ Enregistrer│    │  Generer  │
        ╰────┬─────╯    │date_achat│  ╰┬──────────╯    ╰─────┬─────╯
             │ 1,1      ╰─────┬───╯   │ 1,1                  │ 1,1
        ┌────┴─────┐     0,n  │  ┌────┴──────────┐     ┌─────┴──────┐
        │ Barista  │    ┌─────┴──────────┐        │     │ Evenement  │
        └──────────┘    │  Amelioration  │  Cours du    └────────────┘
                        └────────────────┘    Grain
```

---

## 2. MLD — Modèle Logique de Données

> Passage MCD → MLD selon les règles Merise :
> - Entités → Tables (anglais, pluriel, snake_case)
> - Propriétés → Attributs (snake_case)
> - Identifiants → Clés primaires (soulignées, premier attribut)
> - Relation 1:n → Clé étrangère côté "n"
> - Relation n:n → Table de liaison

### 2.1 Traduction des entités

| Entité MCD | Table MLD |
|------------|-----------|
| Joueur | `players` |
| Partie | `games` |
| Barista | `baristas` |
| Amelioration | `upgrades` |
| Cours du Grain | `market_ticks` |
| Evenement | `narrative_events` |

### 2.2 Traduction des relations

| Relation MCD | Type | Résultat MLD |
|-------------|------|-------------|
| Joueur — Lancer — Partie | 1:n | Clé étrangère `#player_id` dans `games` |
| Partie — Employer — Barista | 1:n | Clé étrangère `#game_id` dans `baristas` |
| Partie — Debloquer — Amelioration | n:n | Table de liaison `games_unlock_upgrades` |
| Partie — Enregistrer — Cours du Grain | 1:n | Clé étrangère `#game_id` dans `market_ticks` |
| Partie — Generer — Evenement | 1:n | Clé étrangère `#game_id` dans `narrative_events` |

### 2.3 Schéma MLD complet

```
players(id, username, email, password, created_at)

games(id, money, total_coffees_produced, coffees_in_stock, total_coffees_sold,
      beans_stock, beans_capacity, cup_price, demand_base, marketing_level,
      click_power, production_per_sec, last_tick_at, updated_at, #player_id)

baristas(id, name, type, speed, hired_at, #game_id)

upgrades(id, name, slug, category, description, effect_type, effect_value,
         cost, unlock_condition_type, unlock_condition_value, is_hidden)

market_ticks(id, bean_price, created_at, #game_id)

narrative_events(id, trigger_type, trigger_value, content, created_at, #game_id)

games_unlock_upgrades(#game_id, #upgrade_id, purchased_at)
```

**Légende :**
- `id` souligné = clé primaire
- `#attribut` = clé étrangère
- `#game_id, #upgrade_id` soulignés ensemble dans `games_unlock_upgrades` = clé primaire composée

---

## 3. MPD — Modèle Physique de Données

> Adaptation du MLD pour **PostgreSQL** via SQL (LDD).

### 3.1 Script SQL de création

```sql
-- ============================================
-- MPD — Idle Coffee Empire
-- SGBD : PostgreSQL
-- ============================================

-- Table : players
CREATE TABLE players (
    id              SERIAL          PRIMARY KEY,
    username        VARCHAR(50)     NOT NULL UNIQUE,
    email           VARCHAR(255)    NOT NULL UNIQUE,
    password        VARCHAR(255)    NOT NULL,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table : games
CREATE TABLE games (
    id                      SERIAL          PRIMARY KEY,
    money                   NUMERIC(12,2)   NOT NULL DEFAULT 0.00,
    total_coffees_produced  BIGINT          NOT NULL DEFAULT 0,
    coffees_in_stock        INTEGER         NOT NULL DEFAULT 0,
    total_coffees_sold      BIGINT          NOT NULL DEFAULT 0,
    beans_stock             NUMERIC(10,2)   NOT NULL DEFAULT 0.00,
    beans_capacity          NUMERIC(10,2)   NOT NULL DEFAULT 500.00,
    cup_price               NUMERIC(6,2)    NOT NULL DEFAULT 2.50,
    demand_base             NUMERIC(5,2)    NOT NULL DEFAULT 50.00,
    marketing_level         INTEGER         NOT NULL DEFAULT 0,
    click_power             INTEGER         NOT NULL DEFAULT 1,
    production_per_sec      NUMERIC(8,2)    NOT NULL DEFAULT 0.00,
    last_tick_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    player_id               INTEGER         NOT NULL UNIQUE,

    CONSTRAINT fk_games_player
        FOREIGN KEY (player_id) REFERENCES players(id)
        ON DELETE CASCADE
);

-- Table : baristas
CREATE TABLE baristas (
    id          SERIAL          PRIMARY KEY,
    name        VARCHAR(100)    NOT NULL,
    type        VARCHAR(20)     NOT NULL DEFAULT 'normal',
    speed       NUMERIC(6,2)   NOT NULL DEFAULT 1.00,
    hired_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    game_id     INTEGER         NOT NULL,

    CONSTRAINT fk_baristas_game
        FOREIGN KEY (game_id) REFERENCES games(id)
        ON DELETE CASCADE
);

-- Table : upgrades (données de référence)
CREATE TABLE upgrades (
    id                      SERIAL          PRIMARY KEY,
    name                    VARCHAR(100)    NOT NULL,
    slug                    VARCHAR(100)    NOT NULL UNIQUE,
    category                VARCHAR(30)     NOT NULL,
    description             TEXT            NOT NULL,
    effect_type             VARCHAR(50)     NOT NULL,
    effect_value            NUMERIC(10,2)   NOT NULL,
    cost                    NUMERIC(12,2)   NOT NULL,
    unlock_condition_type   VARCHAR(50),
    unlock_condition_value  NUMERIC(12,2),
    is_hidden               BOOLEAN         NOT NULL DEFAULT FALSE
);

-- Table de liaison : games_unlock_upgrades
CREATE TABLE games_unlock_upgrades (
    game_id         INTEGER     NOT NULL,
    upgrade_id      INTEGER     NOT NULL,
    purchased_at    TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_games_unlock_upgrades
        PRIMARY KEY (game_id, upgrade_id),
    CONSTRAINT fk_guu_game
        FOREIGN KEY (game_id) REFERENCES games(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_guu_upgrade
        FOREIGN KEY (upgrade_id) REFERENCES upgrades(id)
        ON DELETE CASCADE
);

-- Table : market_ticks
CREATE TABLE market_ticks (
    id          SERIAL          PRIMARY KEY,
    bean_price  NUMERIC(6,2)    NOT NULL,
    created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    game_id     INTEGER         NOT NULL,

    CONSTRAINT fk_market_ticks_game
        FOREIGN KEY (game_id) REFERENCES games(id)
        ON DELETE CASCADE
);

-- Table : narrative_events
CREATE TABLE narrative_events (
    id              SERIAL          PRIMARY KEY,
    trigger_type    VARCHAR(50)     NOT NULL,
    trigger_value   VARCHAR(100),
    content         TEXT            NOT NULL,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    game_id         INTEGER         NOT NULL,

    CONSTRAINT fk_narrative_events_game
        FOREIGN KEY (game_id) REFERENCES games(id)
        ON DELETE CASCADE
);

-- ============================================
-- Index pour les performances
-- ============================================
CREATE INDEX idx_games_player_id ON games(player_id);
CREATE INDEX idx_baristas_game_id ON baristas(game_id);
CREATE INDEX idx_market_ticks_game_id ON market_ticks(game_id);
CREATE INDEX idx_market_ticks_created_at ON market_ticks(created_at);
CREATE INDEX idx_narrative_events_game_id ON narrative_events(game_id);
CREATE INDEX idx_narrative_events_created_at ON narrative_events(created_at);
```

### 3.2 Types de données choisis

| Type PostgreSQL | Utilisation | Justification |
|----------------|-------------|---------------|
| `SERIAL` | Clés primaires | Auto-incrémenté par PostgreSQL |
| `VARCHAR(n)` | Textes courts (noms, emails, slugs) | Limite la taille pour la performance |
| `TEXT` | Textes longs (description, contenu IA) | Pas de limite de taille |
| `NUMERIC(p,s)` | Argent, prix, vitesse | Précision décimale exacte (pas de flottant) |
| `INTEGER` | Compteurs entiers | Stock, niveaux, puissance de clic |
| `BIGINT` | Grands compteurs | Total de cafés (peut dépasser 2 milliards) |
| `BOOLEAN` | Flags | `is_hidden` pour les upgrades cachés |
| `TIMESTAMP` | Dates et heures | Tous les horodatages (ticks, achats, etc.) |

### 3.3 Diagramme des tables (vue relationnelle)

```
┌─────────────┐       ┌─────────────────────┐       ┌──────────────┐
│   players   │       │       games         │       │   baristas   │
├─────────────┤       ├─────────────────────┤       ├──────────────┤
│ PK id       │──1:n─→│ PK id               │←─n:1──│ PK id        │
│ username    │       │ money               │       │ name         │
│ email       │       │ total_coffees_prod. │       │ type         │
│ password    │       │ coffees_in_stock    │       │ speed        │
│ created_at  │       │ total_coffees_sold  │       │ hired_at     │
└─────────────┘       │ beans_stock         │       │ FK game_id   │
                      │ beans_capacity      │       └──────────────┘
                      │ cup_price           │
                      │ demand_base         │       ┌──────────────────────┐
                      │ marketing_level     │       │ games_unlock_upgrades│
                      │ click_power         │       ├──────────────────────┤
                      │ production_per_sec  │←─n:n─→│ PK,FK game_id        │
                      │ last_tick_at        │       │ PK,FK upgrade_id     │
                      │ updated_at          │       │ purchased_at         │
                      │ FK player_id        │       └────────┬─────────────┘
                      └────────┬──────┬─────┘                │
                               │      │              ┌───────┴────────┐
                          1:n  │      │ 1:n          │   upgrades     │
                               │      │              ├────────────────┤
                    ┌──────────┴──┐ ┌─┴────────────┐ │ PK id          │
                    │market_ticks │ │narr._events  │ │ name           │
                    ├─────────────┤ ├──────────────┤ │ slug           │
                    │ PK id       │ │ PK id        │ │ category       │
                    │ bean_price  │ │ trigger_type │ │ description    │
                    │ created_at  │ │ trigger_value│ │ effect_type    │
                    │ FK game_id  │ │ content      │ │ effect_value   │
                    └─────────────┘ │ created_at   │ │ cost           │
                                    │ FK game_id   │ │ unlock_cond.   │
                                    └──────────────┘ │ is_hidden      │
                                                     └────────────────┘
```

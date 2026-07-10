# ☕ Idle Coffee Empire

Idle/incremental game jouable dans le navigateur : produis du café, embauche des
baristas, débloque des upgrades et subis les aléas d'un marché piloté par une IA
locale (Ollama). Backend **NestJS**, frontend **Nuxt 4**, base **PostgreSQL**,
temps réel via **WebSocket**.

> Architecture détaillée : [ARCHITECTURE.md](ARCHITECTURE.md) · Cadrage :
> [CADRAGE.md](CADRAGE.md) · Schéma BDD : [DATABASE.md](DATABASE.md)

## Prérequis

- **Node.js 20+** et npm
- **Docker** + Docker Compose (pour PostgreSQL et Ollama)

## Démarrage rapide

Depuis la racine du projet, 3 commandes :

```bash
docker compose up -d   # PostgreSQL + Ollama (télécharge llama3.2 tout seul)
npm install            # installe la racine, le backend ET le frontend, crée backend/.env
npm run dev            # lance backend + frontend ensemble
```

Puis ouvre **http://localhost:3000**.

- Frontend (Nuxt) : http://localhost:3000
- Backend (NestJS API + WebSocket) : http://localhost:3001
- PostgreSQL : `localhost:5432` (user/mdp/base : `coffee` / `coffee` / `coffee_empire`)
- Ollama : http://localhost:11434

Le schéma de base et les données d'upgrades sont créés automatiquement au
premier lancement du backend (`synchronize` + seed). Aucune migration à jouer.

## À propos de l'IA (Ollama)

Les événements marché sont générés par le modèle `llama3.2` via Ollama. Le
`docker compose up` télécharge le modèle automatiquement (~2 Go la première fois).

**L'IA est optionnelle** : si Ollama est indisponible, le jeu bascule
automatiquement sur 12 événements prédéfinis. Le jeu reste pleinement jouable
sans IA.

Configuration via `backend/.env` : `OLLAMA_URL` et `OLLAMA_MODEL`.

## Scripts racine

| Commande | Effet |
|----------|-------|
| `npm run dev` | Lance backend + frontend en parallèle (hot reload) |
| `npm run services` | Démarre PostgreSQL + Ollama (`docker compose up -d`) |
| `npm run services:down` | Arrête les conteneurs |
| `npm run install:all` | Réinstalle les dépendances back + front |

## Lancer sans Docker

Si tu préfères tes propres services :

1. Une instance PostgreSQL avec une base `coffee_empire`.
2. (Optionnel) [Ollama](https://ollama.com) installé + `ollama pull llama3.2`.
3. Copie `backend/.env.example` vers `backend/.env` et adapte les identifiants BDD.
4. `npm install` puis `npm run dev`.

## Limites connues & pistes d'amélioration

Choix assumés dans le périmètre actuel, et ce qu'on ferait ensuite :

- **Authentification mono-rôle.** Tous les comptes sont des joueurs ; il n'y a
  pas de gestion de rôles (admin/joueur). Le JWT ne porte donc pas de `role`.
  Piste : ajouter un champ `role` sur `Player` + un `RolesGuard` pour un back-office.
- **Pas de tests automatisés ni de CI.** Hors périmètre du projet, mais la
  logique de gameplay (formules, tick engine) et l'auth mériteraient des tests
  unitaires et e2e.
- **`synchronize: true` (TypeORM).** Pratique en dev, à remplacer par des
  migrations versionnées avant tout déploiement.
- **IA locale (Ollama).** Dépend d'un service local ; le fallback de 12
  événements garantit la jouabilité, mais la variété est réduite sans le LLM.
  Piste : mise en cache des générations et enrichissement du prompt (historique).

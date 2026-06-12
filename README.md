# MarocDisplay

> Plateforme de **digital signage cloud** — gestion à distance d'écrans
> publicitaires et informationnels (restaurants, commerces, banques, hôtels).
>
> Le client gère ses médias, compose des layouts, planifie l'affichage et
> pousse le contenu vers ses écrans physiques en temps réel.

**Version :** MVP (monolithique modulaire)
**Document de référence :** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — source de vérité de toute décision technique.

---

## Stack

| Couche            | Technologie                                  |
|-------------------|----------------------------------------------|
| Backend           | NestJS 11 + TypeScript                        |
| Base de données   | PostgreSQL 16 + Prisma 6                      |
| Stockage médias   | MinIO (compatible S3)                         |
| Real-time devices | MQTT via EMQX                                 |
| Cache / queues    | Redis 7 + BullMQ                              |
| Dashboard Web     | Next.js 16 + Tailwind + shadcn/ui            |
| App mobile        | React Native + Expo *(stub — chantier 20)*   |
| Player            | Kotlin natif *(stub — chantier 19)*          |
| Infra dev         | Docker Compose                               |

---

## Structure du dépôt

```
marocdisplay/
├── backend/          API NestJS monolithique (port 4000)
├── dashboard/        Dashboard Next.js (port 3000)
├── mobile/           App React Native + Expo (stub)
├── player-android/   Player Kotlin (stub)
├── infra/            Docker Compose, Caddy, init MinIO/Postgres
└── docs/             ARCHITECTURE, DEVELOPMENT, DEPLOYMENT
```

---

## Quickstart (dev)

Prérequis : **Node 22+**, **Docker + Docker Compose**, Linux/macOS.

```bash
# 1. Infra (Postgres, Redis, MinIO, EMQX)
cd infra
docker compose up -d
docker compose ps          # tous les services doivent être "healthy"

# 2. Backend
cd ../backend
npm install
npx prisma migrate dev --name init
npm run start:dev          # → http://localhost:4000
curl http://localhost:4000/api/health

# 3. Dashboard
cd ../dashboard
npm install
npm run dev                # → http://localhost:3000
```

> Le détail des étapes, prérequis et dépannage : [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).

---

## État du projet

Développement **chantier par chantier** (voir section 11 de l'architecture).
Chantier en cours : **0 — Bootstrap**.

## Licence

À définir — voir `LICENSE`.
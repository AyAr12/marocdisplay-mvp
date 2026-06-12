# MarocDisplay — Backend API

API NestJS monolithique modulaire du MVP MarocDisplay.

## Stack

- **NestJS 11** + TypeScript (strict)
- **PostgreSQL 16** via Prisma 6
- **Redis 7** (cache, BullMQ)
- **MinIO** (stockage S3-compatible)
- **EMQX** (MQTT pour les devices)

## Lancement rapide

```bash
# Prérequis : l'infra Docker doit tourner (cd ../infra && docker compose up -d)
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run start:dev
```

- API : http://localhost:4000/api
- Swagger : http://localhost:4000/api/docs
- Health check : `curl http://localhost:4000/api/health`

## Tests

```bash
npm test           # unitaires
npm run test:e2e   # end-to-end
npm run test:cov   # couverture
```

## Documentation complète

Voir [`../docs/DEVELOPMENT.md`](../docs/DEVELOPMENT.md) pour le guide de développement complet et [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) pour les décisions d'architecture.
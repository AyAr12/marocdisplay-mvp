# Déploiement en production — MarocDisplay MVP

> Ce document sera complété au **chantier 21** (déploiement Debian + Caddy + Docker Compose en prod).

---

## Cible

- Un seul serveur Debian (VPS 4 vCPU, 8 GB RAM, 200 GB SSD)
- Caddy pour le TLS automatique
- Docker Compose pour tous les services
- Backup quotidien de PostgreSQL vers un stockage externe

## Domaines

| Service | Domaine |
|---|---|
| Dashboard | `app.marocdisplay.ma` |
| API | `api.marocdisplay.ma` |
| MQTT (WSS) | `mqtt.marocdisplay.ma` |

## Fichiers prévus

- `infra/docker-compose.prod.yml` — compose de production (backend + dashboard + Caddy)
- `infra/Caddyfile` — configuration du reverse proxy
- `backend/Dockerfile` — image de production du backend NestJS
- `dashboard/Dockerfile` — image de production du dashboard Next.js

## Procédure

À documenter (chantier 21).
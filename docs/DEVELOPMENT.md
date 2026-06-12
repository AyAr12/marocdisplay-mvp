# Guide de développement — MarocDisplay MVP

> Comment lancer le projet en local et travailler dessus au quotidien.

---

## Prérequis

| Outil | Version minimale | Vérification |
|---|---|---|
| Node.js | 22 LTS | `node -v` |
| npm | 10+ (livré avec Node 22) | `npm -v` |
| Docker | 24+ | `docker -v` |
| Docker Compose | v2 (intégré à Docker Desktop / plugin) | `docker compose version` |
| Git | 2.x | `git --version` |
| OS | Linux Debian (recommandé), macOS, WSL2 | — |

> **Pourquoi Node 22 ?** NestJS 11 et Next.js 16 l'exigent comme baseline LTS.

---

## Structure des terminaux

Le développement utilise **3 terminaux** (ou 3 panneaux tmux / VS Code) :

```
Terminal 1 — Infra         docker compose (Postgres, Redis, MinIO, EMQX)
Terminal 2 — Backend       NestJS en watch mode (port 4000)
Terminal 3 — Dashboard     Next.js en dev mode (port 3000)
```

---

## Premier lancement (installation complète)

### 1. Cloner le dépôt

```bash
git clone <url-du-repo> ~/marocdisplay
cd ~/marocdisplay
```

### 2. Infra (Terminal 1)

```bash
cd infra
docker compose up -d
```

Vérifier que tous les services tournent :

```bash
docker compose ps
```

Résultat attendu :

```
NAME                        STATUS
marocdisplay-postgres       running (healthy)
marocdisplay-redis          running (healthy)
marocdisplay-minio          running (healthy)
marocdisplay-minio-init     exited (0)          ← normal, c'est un one-shot
marocdisplay-emqx           running (healthy)
```

> Le premier démarrage de MinIO et EMQX peut prendre 20-30 secondes.
> `minio-init` crée les buckets puis s'arrête — un exit code 0 est le comportement attendu.

### 3. Backend (Terminal 2)

```bash
cd backend
cp .env.example .env        # copier le template (une seule fois)
npm install                 # installe les deps + prisma generate (postinstall)
npx prisma migrate dev --name init   # crée les 22 tables dans Postgres
npm run start:dev           # hot reload sur :4000
```

Vérifier :

```bash
curl http://localhost:4000/api/health
# → {"status":"ok","timestamp":"...","db":"connected"}
```

La documentation Swagger est accessible sur http://localhost:4000/api/docs (hors production uniquement).

### 4. Dashboard (Terminal 3)

```bash
cd dashboard
cp .env.local.example .env.local   # copier le template (une seule fois)
npm install
npm run dev                        # hot reload sur :3000
```

Ouvrir http://localhost:3000 — « MarocDisplay / MVP » + bouton de toggle thème.

---

## Lancements suivants (quotidien)

L'infra Docker persiste ses données dans des volumes nommés — pas besoin de recréer les bases à chaque fois.

```bash
# Terminal 1
cd infra && docker compose up -d

# Terminal 2
cd backend && npm run start:dev

# Terminal 3
cd dashboard && npm run dev
```

---

## Commandes utiles

### Infra

```bash
cd infra

docker compose up -d          # démarrer tous les services
docker compose ps              # état des services
docker compose logs -f         # tous les logs en streaming
docker compose logs -f emqx    # logs d'un service spécifique
docker compose stop            # stopper sans supprimer les volumes
docker compose down            # stopper + supprimer les conteneurs
docker compose down -v         # stopper + supprimer conteneurs ET volumes (reset complet)
```

### Backend

```bash
cd backend

npm run start:dev              # mode watch (développement)
npm run start:debug            # mode watch + inspecteur Node.js
npm run build                  # compilation TypeScript → dist/
npm run start:prod             # lancer le build compilé
npm test                       # tests unitaires (Jest)
npm run test:watch             # tests en mode watch
npm run test:cov               # tests + rapport de couverture
npm run test:e2e               # tests end-to-end
npm run lint                   # ESLint
npm run format                 # Prettier
```

### Prisma

```bash
cd backend

npx prisma migrate dev --name <description>   # créer + appliquer une migration
npx prisma migrate deploy                     # appliquer les migrations en prod
npx prisma generate                           # régénérer le client TypeScript
npx prisma studio                             # GUI web pour explorer la base (port 5555)
npx prisma db seed                            # peupler la base (chantier 8+)
npx prisma migrate reset                      # reset complet : drop + recreate + seed
```

### Dashboard

```bash
cd dashboard

npm run dev                    # mode développement (Turbopack)
npm run build                  # build de production
npm run start                  # servir le build de production
npm run lint                   # ESLint
npx shadcn@latest add <composant>   # ajouter un composant shadcn/ui
```

---

## Services et ports

| Service | Port | URL en dev | Identifiants |
|---|---|---|---|
| Backend API | 4000 | http://localhost:4000/api | — |
| Swagger | 4000 | http://localhost:4000/api/docs | — |
| Dashboard | 3000 | http://localhost:3000 | — |
| PostgreSQL | 5432 | — | `marocdisplay` / `marocdisplay_dev` |
| Redis | 6379 | — | pas d'auth en dev |
| MinIO API | 9000 | — | `marocdisplay` / `marocdisplay_dev` |
| MinIO Console | 9001 | http://localhost:9001 | `marocdisplay` / `marocdisplay_dev` |
| EMQX MQTT | 1883 | — | pas d'auth en dev |
| EMQX WebSocket | 8083 | — | — |
| EMQX Dashboard | 18083 | http://localhost:18083 | `admin` / `public` |

---

## Variables d'environnement

Les fichiers `.env.example` (backend) et `.env.local.example` (dashboard) sont les templates de référence. Ils contiennent des valeurs par défaut qui fonctionnent avec l'infra Docker Compose de dev.

Ne modifie jamais les `.example` pour y mettre des secrets — les vrais secrets vont dans `.env` / `.env.local` (gitignorés).

---

## Troubleshooting

### Port déjà occupé

```
Error: listen EADDRINUSE :::4000
```

Un autre processus utilise le port. Trouver et tuer :

```bash
lsof -i :4000          # identifier le PID
kill -9 <PID>
```

Même logique pour les ports 3000, 5432, 6379, 9000.

### Postgres refuse la connexion

```
Can't reach database server at localhost:5432
```

Vérifier que le conteneur tourne : `docker compose ps postgres`. S'il est en `restarting`, regarder les logs : `docker compose logs postgres`. Cause fréquente : un autre Postgres local occupe le port 5432 — le stopper ou changer le port dans `docker-compose.yml` et `.env`.

### prisma migrate dev échoue

```
Error: P1001: Can't reach database server
```

L'infra n'est pas démarrée, ou Postgres n'a pas fini de démarrer (healthcheck pas encore passé). Attendre quelques secondes et réessayer.

```
Error: P3009: migrate found failed migrations
```

Une migration précédente a échoué. Reset complet :

```bash
npx prisma migrate reset    # drop la base + recrée + applique toutes les migrations
```

### MinIO init échoue (buckets non créés)

Vérifier les logs : `docker compose logs minio-init`. Si MinIO n'était pas prêt, relancer :

```bash
docker compose run --rm minio-init
```

### EMQX apparaît "unhealthy" longtemps

EMQX met ~30 secondes à démarrer. Si `docker compose ps` montre `starting` pendant plus d'une minute, vérifier la mémoire disponible (EMQX demande ~500 MB RAM). Logs : `docker compose logs emqx`.

### Le dashboard ne se connecte pas à l'API

Vérifier que `NEXT_PUBLIC_API_URL` dans `.env.local` pointe bien vers `http://localhost:4000`. Le backend doit tourner et son CORS doit autoriser `http://localhost:3000` (c'est le cas par défaut via `CORS_ORIGIN` dans le `.env` du backend).

### Reset complet (tout repartir de zéro)

```bash
cd infra
docker compose down -v       # supprime les volumes (données Postgres, Redis, MinIO)
docker compose up -d         # recrée tout

cd ../backend
npx prisma migrate dev --name init    # recrée le schéma
```
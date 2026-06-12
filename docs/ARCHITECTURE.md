# ARCHITECTURE.md — MarocDisplay MVP
 
> Version monolithique du projet MarocDisplay, conçue pour être démontrable en 2-3 mois.
> Document source de vérité — toute décision technique du MVP est documentée ici.
 
---
 
## 1. Vision et contexte
 
MarocDisplay est une plateforme de digital signage cloud — gestion à distance d'écrans publicitaires et informationnels installés chez des clients (restaurants, commerces, banques, hôtels).
 
Le client crée son compte, ajoute ses médias (images, vidéos, documents), compose des layouts visuels (mise en page de plusieurs zones), planifie quand chaque contenu s'affiche, et pousse tout cela vers ses écrans physiques en temps réel.
 
Le MVP vise une production limitée — quelques dizaines de clients beta, quelques centaines d'écrans. Ni plus, ni moins. L'architecture monolithique modulaire reflète ce scope.
 
---
 
## 2. Principes directeurs
 
**Simplicité avant scalabilité.** Le MVP n'a pas besoin de microservices, Kafka, ClickHouse, multi-region. Un seul backend NestJS, une seule DB Postgres, un MinIO local. Quand le volume justifiera la scale, on évoluera.
 
**Un user = un tenant.** Pas de multi-tenant complexe (memberships, RBAC granulaire, scope par groupes). Chaque compte est isolé, gère ses écrans, son contenu, son scheduling. Cela élimine 30% de la complexité.
 
**Polymorphisme des devices.** Le player Android est le premier client, mais l'architecture doit accepter d'autres types (Raspberry Pi, web display, smart TV) sans refonte. La table `devices` a un champ `platform` extensible.
 
**Données externes via Apps.** Les zones qui affichent du contenu dynamique externe (file d'attente, ventes en direct) sont des Apps configurables. Le MVP fournit le mécanisme générique, les Apps spécifiques (queue display, weather, RSS) sont ajoutées progressivement.
 
**Bibliothèque riche prête à l'emploi.** L'utilisateur n'est pas un designer. La plateforme offre des Templates de layouts pré-faits, des Elements SVG (formes, icônes, badges), des Stickers (SVG + GIF animés style Picsart). Le user importe, configure, utilise.
 
---
 
## 3. Stack technique
 
| Couche | Technologie | Justification |
|---|---|---|
| Backend | NestJS 11 + TypeScript | Monolithique modulaire, écosystème mature, validation/DI/swagger inclus |
| Base de données | PostgreSQL 16 + Prisma 6 | Source de vérité unique, schéma typé end-to-end |
| Stockage médias | MinIO en Docker | Compatible S3, déployable sur le serveur du MVP |
| Real-time devices | MQTT via EMQX en Docker | Standard IoT, QoS, persistent connections |
| Cache | Redis 7 | Sessions, rate limiting, cache court |
| Queue de processing | BullMQ (sur Redis) | Transcodage vidéo, thumbnails, conversions |
| Dashboard Web | Next.js 16 + TypeScript + Tailwind + shadcn/ui | Server components, Turbopack, design system clair/sombre |
| App mobile | React Native + Expo + TypeScript | Monitoring rapide pour admins en déplacement |
| Player Android | Kotlin natif + Jetpack | Mode kiosk, MQTT persistent, ExoPlayer, WebView |
| Reverse proxy | Caddy ou Nginx | TLS auto, simple, suffisant |
| Conteneurisation | Docker Compose | Tout tourne sur une seule machine Linux Debian |
 
Pas de Kafka, pas de ClickHouse, pas de Kubernetes, pas de Terraform, pas de microservices. Tout cela viendra plus tard.
 
---
 
## 4. Architecture globale
 
```
                          ┌─────────────────────┐
                          │   Caddy / Nginx     │  HTTPS, routing
                          │   (port 80/443)     │
                          └──────────┬──────────┘
                                     │
            ┌────────────────────────┼────────────────────────┐
            │                        │                        │
            ▼                        ▼                        ▼
   ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
   │ Dashboard Web   │     │  Backend API    │     │   EMQX MQTT     │
   │ (Next.js)       │     │  (NestJS)       │     │  (port 8083)    │
   │ port 3000       │     │  port 4000      │     │  WSS pour devices│
   └─────────────────┘     └────────┬────────┘     └─────────────────┘
                                    │                       ▲
                                    ▼                       │
                          ┌─────────────────────┐           │
                          │   PostgreSQL 16     │           │
                          │   port 5432         │           │
                          └─────────────────────┘           │
                                                            │
                          ┌─────────────────────┐           │
                          │   Redis 7           │           │
                          │   port 6379         │           │
                          └─────────────────────┘           │
                                                            │
                          ┌─────────────────────┐           │
                          │   MinIO             │           │
                          │   port 9000/9001    │           │
                          └─────────────────────┘           │
                                                            │
                          ┌─────────────────────┐           │
                          │ App mobile (RN)     │           │
                          │ Monitoring          │           │
                          └─────────────────────┘           │
                                                            │
                          ┌─────────────────────┐           │
                          │ Player Android      ├───────────┘
                          │ (Kotlin)            │  MQTT WSS
                          └─────────────────────┘
```
 
Tout tourne sur **une seule machine Debian** via Docker Compose, sauf le Dashboard Next.js qui peut tourner en dev sur le poste du dev. En prod, le Dashboard est aussi conteneurisé.
 
---
 
## 5. Backend NestJS — organisation modulaire
 
```
backend/
├── src/
│   ├── main.ts                          Bootstrap, port 4000, prefix /api
│   ├── app.module.ts                    Importe tous les modules
│   │
│   ├── common/                          Code transverse
│   │   ├── prisma/                      PrismaService
│   │   ├── auth/                        JWT strategy, guards, decorators
│   │   ├── storage/                     S3/MinIO client + presigned URLs
│   │   ├── mqtt/                        Client MQTT pour publier vers les devices
│   │   ├── queue/                       BullMQ queue + processor base
│   │   └── http/                        Wrappers fetch, error handlers
│   │
│   ├── auth/                            Module Auth
│   │   ├── auth.controller.ts           POST /auth/register, /login, /refresh, /logout, /me
│   │   ├── auth.service.ts
│   │   └── dto/
│   │
│   ├── media/                           Module Médias
│   │   ├── media.controller.ts          CRUD + upload presigned + storage usage
│   │   ├── media.service.ts
│   │   ├── processors/                  Workers BullMQ
│   │   │   ├── image.processor.ts       Sharp thumbnails
│   │   │   ├── video.processor.ts       FFmpeg transcode
│   │   │   └── document.processor.ts    LibreOffice → images
│   │   └── dto/
│   │
│   ├── folders/                         Module Dossiers (arborescence)
│   │
│   ├── playlists/                       Module Playlists
│   │   ├── playlists.controller.ts      CRUD + items + reorder
│   │   ├── playlists.service.ts
│   │   └── dto/
│   │
│   ├── layouts/                         Module Layouts
│   │   ├── layouts.controller.ts        CRUD + duplicate + DAG validation
│   │   ├── layouts.service.ts
│   │   ├── layout-validator.service.ts
│   │   ├── dag-validator.service.ts     Anti-cycle playlist ↔ layout
│   │   └── dto/
│   │
│   ├── schedules/                       Module Schedules
│   │   ├── schedules.controller.ts      CRUD + rules + evaluator + export
│   │   ├── schedules.service.ts
│   │   ├── evaluator.service.ts         Résolution de conflits
│   │   ├── rule-matcher.service.ts      Match à un instant t
│   │   └── dto/
│   │
│   ├── devices/                         Module Devices
│   │   ├── devices.controller.ts        CRUD + enrollment + commands + screenshots
│   │   ├── devices.service.ts
│   │   ├── enrollment.service.ts        Tokens + QR code
│   │   ├── commands.service.ts          MQTT publish + status tracking
│   │   └── dto/
│   │
│   ├── apps/                            Module Apps (widgets)
│   │   ├── apps.controller.ts           Catalog (lecture) + instances (CRUD)
│   │   ├── apps.service.ts
│   │   └── dto/
│   │
│   ├── assets/                          Module Bibliothèques globales
│   │   ├── elements.controller.ts       SVG formes/icônes (lecture)
│   │   ├── stickers.controller.ts       SVG + GIF animés (lecture)
│   │   ├── templates.controller.ts      Layouts pré-faits importables
│   │   └── *.service.ts
│   │
│   ├── data-points/                     Module pour données externes (V2 prep)
│   │   ├── data-points.controller.ts    POST pour pousser, GET pour lire
│   │   ├── data-points.service.ts
│   │   └── api-keys.controller.ts       Génération de clés d'API tenant
│   │
│   └── public/                          Module endpoints publics (player)
│       ├── public.controller.ts         /public/enroll, /public/schedule/:id/export
│       └── public.service.ts
│
├── prisma/
│   ├── schema.prisma                    Source de vérité du schéma DB
│   ├── migrations/
│   └── seed.ts                          Seed des Elements, Stickers, Templates, Apps catalog
│
└── test/
    ├── unit/
    └── e2e/
```
 
Tout dans **un seul service NestJS** qui écoute sur le port 4000. Pas de gateway, pas d'auth-common, pas de package partagé pour le moment. Le code est organisé en modules NestJS classiques, chacun avec son controller + service + dto.
 
---
 
## 6. Modèle de données simplifié
 
### 6.1 Suppressions par rapport au modèle microservices
 
- **`tenant_memberships`** : supprimé. Le `user` a directement un `tenantId`.
- **`device_groups`** : optionnel, on garde une table simple `device_groups` mais sans le scope par groupe (juste pour organiser visuellement).
- **`scope_type` et `scope_group_ids`** : supprimés des memberships (qui n'existent plus).
- **`role`** : supprimé. Plus de RBAC, le user est seul propriétaire de son tenant.
- **`parent_tenant_id`, `custom_domain`, `branding`** : supprimés (pas de white-label).
- **`admin_users`, `admin_refresh_tokens`** : supprimés (pas de backoffice séparé dans le MVP — on fera un seed manuel).
- **`outbox_events`** : supprimé (pas de Kafka, pas besoin du pattern Outbox).
- **`stripe_customer_id`, `stripe_subscription_id`** : supprimés du tenant (pas de billing au MVP).
### 6.2 Tables principales du MVP
 
```
users
  id, email, password_hash, name, avatar_url, email_verified
  tenant_id (NOT NULL — un user = un tenant)
  created_at, updated_at, deleted_at
 
tenants
  id, name, slug
  plan (free pour tous au début — placeholder)
  status (active | suspended)
  max_devices, max_storage_gb (defaults généreux au MVP)
  created_at, updated_at, deleted_at
 
refresh_tokens
  id, user_id, token_hash, expires_at, revoked_at
 
device_groups (organisation visuelle uniquement)
  id, tenant_id, name, parent_group_id, created_at, updated_at
 
enrollment_tokens
  id, tenant_id, token, group_id?, default_content_type?, default_content_id?
  max_uses, use_count, expires_at, created_by, created_at
 
devices
  id, tenant_id, name, description, group_id?
  platform (android | rpi | web | tizen | other)  ← extensible
  serial_number, model, manufacturer, os_version
  screen_width, screen_height, mac_address, ip_address
  app_version, last_heartbeat_at
  status (provisioning | online | offline | decommissioned)
  content_type, content_id (assigné directement)
  orientation, timezone, volume, brightness, display_on
  working_hours (JSONB), tags (JSONB)
  enrollment_token_id, certificate_fingerprint
  location_lat, location_lng, location_address
  created_at, updated_at, deleted_at
 
folders
  id, tenant_id, name, parent_id, created_at, updated_at, deleted_at
 
media
  id, tenant_id, name, folder_id?
  media_type (image | video | audio | document | webpage)
  original_url, original_size, mime_type, checksum_sha256
  width?, height?, duration_s?, page_count?
  thumbnail_url?, preview_url?, transcoded_urls (JSONB)
  processing_status (pending | processing | completed | failed)
  processing_error?
  webpage_url?, webpage_refresh_s?
  uploaded_by, tags (JSONB)
  created_at, updated_at, deleted_at
 
playlists
  id, tenant_id, name, description, is_loop, default_duration_s, default_transition
  created_by, tags (JSONB), created_at, updated_at, deleted_at
 
playlist_items
  id, tenant_id, playlist_id, content_type (media | app_instance | layout), content_id
  position, duration_s?, transition
  created_at, updated_at
 
layouts
  id, tenant_id, name, description, aspect_ratio
  custom_ratio_w?, custom_ratio_h?, background
  elements (JSONB)  -- éléments unifiés (voir section 7)
  created_by, tags (JSONB), created_at, updated_at, deleted_at
 
schedules
  id, tenant_id, name, description, timezone, is_active, priority
  created_by, created_at, updated_at, deleted_at
 
schedule_rules
  id, tenant_id, schedule_id
  content_type (media | app_instance | playlist | layout), content_id
  rule_type (recurring | specific_date | date_range)
  days_of_week (INT[]), start_time, end_time, start_date, end_date
  priority, created_at, updated_at
 
apps (catalogue global, pas de tenant_id)
  id, slug, name, description, icon_url, category
  html_url, version, config_schema (JSONB), default_config (JSONB)
  is_builtin, is_published, created_at, updated_at
 
app_instances
  id, tenant_id, app_id, name, config (JSONB)
  created_by, created_at, updated_at, deleted_at
 
elements (bibliothèque globale SVG simples — formes, icônes, badges)
  id, slug, name, category, subcategory, tags (JSONB)
  svg_url, svg_content (TEXT), is_colorizable, is_premium
  license, width, height, file_size, download_count, created_at
 
stickers (bibliothèque globale stickers riches — SVG + GIF animés)
  id, slug, name, category, subcategory, tags (JSONB)
  asset_url, asset_type (svg | gif | lottie)
  preview_url (thumbnail statique)
  is_animated, is_premium, license
  width, height, file_size, duration_ms (pour GIF/Lottie)
  download_count, created_at
 
templates (bibliothèque globale de layouts pré-faits)
  id, slug, name, category, tags (JSONB)
  description, thumbnail_url, preview_url
  layout_json (JSONB) -- le layout complet à importer
  aspect_ratio, is_premium, download_count, created_at
 
device_commands
  id, tenant_id, device_id, command_type, payload (JSONB)
  status (pending | sent | delivered | executed | failed | expired)
  error_message?, sent_at?, delivered_at?, executed_at?, expires_at
  created_by, created_at, updated_at
 
screenshots
  id, tenant_id, device_id, url, thumbnail_url
  width, height, file_size, created_at
 
api_keys (pour le module data-points — V2)
  id, tenant_id, name, key_hash, key_prefix
  scopes (JSONB), last_used_at, expires_at?
  created_by, created_at, revoked_at?
 
data_points (V2 prep, pas critique pour MVP)
  id, tenant_id, namespace, key, value (JSONB)
  expires_at?, updated_at, created_at
  -- Index unique sur (tenant_id, namespace, key)
```
 
Le multi-tenant est géré par **le champ `tenant_id` partout** + filtrage applicatif (pas de RLS Postgres au MVP — trop de friction en dev, on l'ajoutera en V2). Chaque requête Prisma inclut `where: { tenantId }`.
 
---
 
## 7. Modèle unifié des éléments de layout
 
Identique à ce qu'on avait décidé en microservices : tous les éléments du layout sont des "zones" avec un `content_type` :
 
```
content_type = "media"       → image ou vidéo (content_id → table media)
content_type = "playlist"    → rotation de contenu (content_id → table playlists)
content_type = "layout"      → layout imbriqué (content_id → table layouts)
content_type = "app"         → widget HTML (content_id → table app_instances)
content_type = "text"        → texte libre (pas de content_id, contenu dans config.text)
content_type = "element"     → SVG simple (content_id → table elements)
content_type = "sticker"     → SVG/GIF/Lottie animé (content_id → table stickers)
```
 
7 types de contenu possibles dans une zone de layout. Toutes les zones partagent : `id`, `x`, `y`, `w`, `h`, `rotation`, `z_index`, `opacity`, `locked`, `config`.
 
Le DAG validator vérifie qu'il n'y a pas de cycle entre playlists et layouts (profondeur max : 5).
 
---
 
## 8. Données externes — Apps configurables (Pattern 1 + préparation V2)
 
### Pour le MVP
 
L'utilisateur qui veut afficher des données externes (file d'attente, ventes en direct, capteurs) utilise le **media type `webpage`** : il fournit une URL web servie par son système on-premise, et le player l'affiche dans une WebView avec auto-refresh.
 
C'est gratuit, ça marche, c'est documenté.
 
### Pour la V2 (architecture prête)
 
La table `data_points` et le module `api-keys` existent dans le schéma dès le MVP, mais ne sont activés qu'en V2. Ils permettent :
 
1. Le client génère une API key dans le dashboard (scope: `data_points.write`)
2. Un agent léger côté client (ou son système on-premise) pousse les données via `POST /api/data-points`
3. Le tenant configure une App "Queue Display" en pointant vers le namespace `queue` de ses data_points
4. Le player affiche les valeurs en temps réel
Ce mécanisme reste **hors scope MVP**. On crée juste les tables vides pour ne pas avoir à migrer plus tard.
 
---
 
## 9. Player Android — points clés
 
- Kotlin natif (cf. décision déjà prise dans les microservices)
- WebView plein écran pour le rendu des layouts (CSS/HTML identique au dashboard)
- ExoPlayer natif superposé pour les vidéos haute performance
- MQTT persistant via Eclipse Paho (ForegroundService)
- Mode kiosk (Device Owner via Android Enterprise)
- Cache local (SQLite + filesystem) — offline first
- Heartbeat MQTT toutes les 30 secondes
Le player s'enregistre via QR code ou token. Le backend lui assigne du contenu, qui est synchronisé localement et affiché en boucle même hors ligne.
 
Note importante : le champ `platform` de la table `devices` est extensible (enum: `android | rpi | web | tizen | other`). Pour le MVP, seul `android` est implémenté. Mais l'architecture supporte d'ajouter un client web ou un Raspberry Pi sans refondre la table devices.
 
---
 
## 10. Bibliothèques globales — Elements, Stickers, Templates
 
**Elements** (formes simples, monochrome ou bi-couleur) :
- ~500 assets au lancement
- Sources : SVGRepo, Heroicons, Lucide, Tabler, Material Symbols
- Format : SVG uniquement, optimisé via SVGO
- Couleur modifiable si `is_colorizable: true`
**Stickers** (graphiques riches, animés ou statiques) :
- ~300 assets au lancement
- Formats supportés : SVG, GIF animé, Lottie JSON
- Pas de colorisation (assets multicolor finis)
- Catégories : Food & drink, Business, Social, Seasonal (Ramadan, Aïd, Noël), Sports, etc.
**Templates** (layouts pré-faits importables) :
- ~50 templates au lancement
- Chaque template = un layout complet (JSON) avec placeholders pour les médias du user
- Catégories : Restaurant, Boutique, Hôtel, Banque, Pharmacie, etc.
- L'utilisateur importe un template → un nouveau layout est créé dans son tenant avec le contenu du template
Tout est servi par le backend NestJS depuis MinIO + table de référence en BDD. Pas de tenant_id (assets globaux). Le seed initial peuple ces 3 tables.
 
---
 
## 11. Méthodologie de développement — agile par chantiers
 
Le projet est découpé en **chantiers indépendants**, livrés un par un. Chaque chantier est testable et déployable seul.
 
### Chantiers prévus (ordre indicatif)
 
```
1.  Bootstrap (Docker Compose, NestJS scaffold, Prisma init, MinIO, Postgres, EMQX)
2.  Auth (register, login, refresh, logout, me)
3.  Tenant management (profil, settings) + Dashboard auth
4.  Folders + Media (upload presigned, processing pipeline, thumbnails)
5.  Dashboard Media UI (grille/tableau, upload, dossiers)
6.  Playlists (CRUD + items + reorder)
7.  Dashboard Playlists UI
8.  Elements + Stickers + Templates (seed des bibliothèques + endpoints lecture)
9.  Dashboard bibliothèques (consultation depuis l'éditeur)
10. Layouts (CRUD + DAG validator + duplicate)
11. Dashboard Layouts UI (sans éditeur graphique)
12. Éditeur de layout graphique (Fabric.js drag/drop, 7 content_types)
13. Schedules (CRUD + rules + evaluator + export)
14. Dashboard Schedules UI
15. Devices (CRUD + groups + enrollment + commands)
16. MQTT broker (EMQX) + Dashboard devices UI
17. Apps catalog + app_instances (CRUD)
18. Dashboard apps UI
19. Player Android (Kotlin, mode kiosk, WebView, ExoPlayer, MQTT)
20. App mobile RN (monitoring uniquement)
21. Déploiement Debian (Caddy + Docker Compose en prod)
```
 
Chaque chantier est livré avec :
- Code complet (backend + frontend selon le chantier)
- Migration Prisma si nouveau schéma
- Tests unitaires + e2e
- Documentation des endpoints (Swagger)
- Demo locale fonctionnelle
Pas tous les chantiers ont du Dashboard — certains sont purement backend, et le Dashboard rattrape ensuite. C'est volontaire pour permettre des démos rapides côté API.
 
---
 
## 12. Ce qui n'est PAS dans le MVP
 
Pour éviter le scope creep :
 
- ❌ **Multi-tenant avec memberships** — un user = un tenant.
- ❌ **RBAC granulaire** — le user est tout-puissant sur son tenant.
- ❌ **White-label / branding custom**.
- ❌ **Stripe billing** — tout le monde a un plan "free" généreux (ex: 20 écrans, 50 GB).
- ❌ **AI Service** — pas de génération de contenu IA.
- ❌ **Backoffice admin séparé** — l'admin de la plateforme est un super user (ajouté via seed).
- ❌ **Analytics ClickHouse** — pas de proof of play, pas de dashboards analytics complexes. Juste des compteurs basiques.
- ❌ **OTA pour le player Android** — l'utilisateur installe l'APK manuellement.
- ❌ **Notifications push mobile** — l'app mobile fait du polling au MVP.
Tous ces points existeront en V2, l'architecture monolithique modulaire permet de les ajouter sans repartir de zéro.
 
---
 
## 13. Déploiement
 
**Environnement de dev** : Linux Debian sur la machine du dev. Tout en Docker Compose.
 
**Environnement de prod (MVP)** : un seul serveur Debian (VPS 4 vCPU, 8 GB RAM, 200 GB SSD). Caddy pour le TLS automatique. Docker Compose pour tous les services. Postgres backupé quotidiennement vers un stockage externe.
 
**Domaine cible** : `app.marocdisplay.ma` pour le dashboard, `api.marocdisplay.ma` pour l'API, `mqtt.marocdisplay.ma` pour EMQX (WSS).
 
Le déploiement est manuel pour le MVP (git pull + docker compose up -d). Pas de CI/CD complexe — on l'ajoutera quand la fréquence de déploiement le justifiera.

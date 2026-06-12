-- ───────────────────────────────────────────────────────────
-- Initialisation Postgres — MarocDisplay
-- Monté dans /docker-entrypoint-initdb.d/ : exécuté UNE SEULE FOIS,
-- au tout premier démarrage du conteneur (volume de données vide).
-- ───────────────────────────────────────────────────────────

-- pgcrypto : gen_random_uuid(), hash, chiffrement symétrique.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- uuid-ossp : uuid_generate_v4() et variantes.
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
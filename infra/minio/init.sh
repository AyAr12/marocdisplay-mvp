#!/bin/sh
# ───────────────────────────────────────────────────────────
# Initialisation des buckets MinIO — MarocDisplay
# Exécuté par le service "minio-init" (image minio/mc) au démarrage.
# Idempotent : peut être relancé sans effet de bord.
# ───────────────────────────────────────────────────────────
set -eu

MC_HOST="http://minio:9000"
ALIAS="local"

# MinIO peut mettre quelques secondes avant d'accepter les connexions.
# On retente l'enregistrement de l'alias jusqu'au succès (le loop ne
# déclenche pas `set -e` tant qu'il est dans la condition de `until`).
echo "→ Connexion à MinIO (${MC_HOST})..."
until mc alias set "$ALIAS" "$MC_HOST" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null 2>&1; do
  echo "  MinIO pas encore prêt, nouvelle tentative dans 2s..."
  sleep 2
done
echo "✓ Connecté à MinIO."

# Création idempotente des buckets (--ignore-existing : aucune erreur si déjà créé).
for bucket in marocdisplay-media marocdisplay-screenshots marocdisplay-assets marocdisplay-releases; do
  mc mb --ignore-existing "$ALIAS/$bucket"
  echo "✓ Bucket prêt : $bucket"
done

# Le bucket "assets" (Elements / Stickers / Templates — bibliothèques globales)
# est lu publiquement par le dashboard et le player, sans URL signée :
# on autorise donc le téléchargement anonyme dessus uniquement.
mc anonymous set download "$ALIAS/marocdisplay-assets"
echo "✓ Téléchargement anonyme activé sur : marocdisplay-assets"

echo "Initialisation MinIO terminée."
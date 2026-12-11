#!/usr/bin/env bash
# Sauvegarde complète du portail dans sauvegardes/AAAA-MM-JJ_HHMM/ :
#   base.sql.gz      la base de données
#   fichiers.tar.gz  images, CV, rapports, vidéos et logos déposés
#   env              la configuration (contient des mots de passe : à garder en lieu sûr)
# Exemple de sauvegarde chaque nuit à 2 h (crontab -e) :
#   0 2 * * * /chemin/vers/uca-centres/sauvegarder.sh >/dev/null
set -euo pipefail
cd "$(dirname "$0")"

dossier="sauvegardes/$(date +%F_%H%M)"
mkdir -p "$dossier"
chmod 700 sauvegardes "$dossier"

docker compose exec -T database sh -c \
  'MYSQL_PWD="$MYSQL_PASSWORD" exec mysqldump --no-tablespaces --single-transaction -u "$MYSQL_USER" "$MYSQL_DATABASE"' \
  | gzip > "$dossier/base.sql.gz"

docker compose exec -T portal tar -czf - -C storage/app public private/videos-centres private/logos-centres private/portraits-centres \
  > "$dossier/fichiers.tar.gz"

cp .env "$dossier/env"
chmod 600 "$dossier"/*

# Keep the 14 most recent backups.
ls -1d sauvegardes/*/ 2>/dev/null | sort | head -n -14 | xargs -r rm -rf

echo "Sauvegarde terminée : $dossier ($(du -sh "$dossier" | cut -f1))"

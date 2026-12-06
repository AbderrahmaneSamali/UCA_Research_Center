#!/usr/bin/env bash
# Installe ou met à jour le portail (Linux, macOS).
#   ./setup.sh           installation, ou mise à jour après un changement de code
#   ./setup.sh --local   essai sur cet ordinateur, sans remplir .env d’abord
# Le script peut être relancé autant de fois que nécessaire : il conserve .env,
# la base de données et les fichiers déposés.
set -euo pipefail
cd "$(dirname "$0")"

local=0
for arg in "$@"; do
  case "$arg" in
    --local) local=1 ;;
    -h|--help) sed -n '2,6p' "$0"; exit 0 ;;
    *) echo "Option inconnue : $arg (voir ./setup.sh --help)" >&2; exit 2 ;;
  esac
done

etape() { printf '\n\033[1m▸ %s\033[0m\n' "$1"; }
erreur() { printf '\n\033[31m✗ %s\033[0m\n' "$1" >&2; exit 1; }

command -v docker >/dev/null 2>&1 || erreur "Docker n'est pas installé : https://docs.docker.com/engine/install/"
docker compose version >/dev/null 2>&1 || erreur "Le plugin « docker compose » (v2) est requis : https://docs.docker.com/compose/install/linux/"
docker info >/dev/null 2>&1 || erreur "Docker ne répond pas. Démarrez-le (sudo systemctl start docker) ou lancez le script avec sudo."

# Valeur d'une variable de .env (sans les guillemets).
lire() { sed -n "s/^$1=//p" .env | tail -n 1 | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/"; }

nouvelle_installation=0
if [ ! -f .env ]; then
  etape "Création de .env et de ses secrets"
  [ -f .env.example ] || erreur ".env.example est introuvable."
  cle=$(head -c 32 /dev/urandom | base64 | tr -d '\n')
  db=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
  admin="Uca-9$(head -c 12 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  awk -v cle="base64:$cle" -v db="$db" -v admin="$admin" '
    /^UCA_APP_KEY=/        { print "UCA_APP_KEY=" cle; next }
    /^UCA_DB_PASSWORD=/    { print "UCA_DB_PASSWORD=" db; next }
    /^UCA_ADMIN_PASSWORD=/ { print "UCA_ADMIN_PASSWORD=" admin; next }
    { print }
  ' .env.example > .env
  chmod 600 .env
  nouvelle_installation=1
  if [ "$local" = 0 ]; then
    printf '\n\033[1m.env est prêt.\033[0m Ouvrez-le (nano .env) et remplissez les sections 1 à 4\n'
    echo "(adresse publique, e-mails, administrateur), puis relancez ./setup.sh."
    echo "Pour un simple essai sur cet ordinateur : ./setup.sh --local"
    exit 0
  fi
fi

if grep -Eq '^COMPOSE_PROFILES=.*https' .env && [ -z "$(lire UCA_PUBLIC_URL)" ]; then
  erreur "Le HTTPS automatique est activé (COMPOSE_PROFILES=https) : indiquez UCA_PUBLIC_URL dans .env, par exemple https://centres.uca.ac.ma"
fi

etape "Construction et démarrage (quelques minutes la première fois)"
docker compose up -d --build --wait --remove-orphans || erreur "Le démarrage a échoué. Détails : docker compose logs portal"

etape "Compte administrateur"
docker compose exec -T portal php artisan db:seed --class=AdminSeeder --force || erreur "La création du compte administrateur a échoué."

# Only into an empty portal: an update never touches the centres, annonces
# and accounts already in service.
etape "Centres thématiques et comptes des coordonnateurs (installation seulement, aucun e-mail envoyé)"
docker compose exec -T portal php artisan centres:importer || erreur "Le chargement des centres a échoué."

etape "Vérification de la configuration"
docker compose exec -T portal php artisan centres:verifier || true

adresse=${UCA_PUBLIC_URL:-$(lire UCA_PUBLIC_URL)}
if [ -z "$adresse" ]; then
  port=${UCA_PORT:-$(lire UCA_PORT)}; adresse="http://127.0.0.1:${port:-3200}"
fi
email=$(lire UCA_ADMIN_EMAIL); [ -n "$email" ] || email="admin.demo@uca.ac.ma"

printf '\n\033[1;32m✓ Portail en service : %s\033[0m\n' "$adresse"
echo "  Administration : $adresse/admin"
echo "  Administrateur : $email"
if [ "$nouvelle_installation" = 1 ]; then
  echo "  Mot de passe initial : $(lire UCA_ADMIN_PASSWORD)   (à changer depuis « Mon compte »)"
else
  echo "  Mot de passe initial : valeur UCA_ADMIN_PASSWORD de .env, s'il n'a pas été changé depuis."
fi

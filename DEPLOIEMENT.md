# Mettre le portail en ligne

Tout tourne dans Docker. Il n’y a rien d’autre à installer sur le serveur : ni PHP, ni Node, ni MySQL, ni tâche planifiée, ni file d’attente.

## Ce qu’il faut

- Un serveur Linux (Ubuntu 22.04 ou plus récent, Debian 12…) avec 2 Go de mémoire et 10 Go de disque libres.
- Docker Engine et son extension Compose v2 : <https://docs.docker.com/engine/install/>.
- Un nom de domaine qui pointe vers ce serveur, par exemple `centres.uca.ac.ma`.
- Un compte d’envoi d’e-mails (SMTP), par exemple une adresse Google Workspace de l’université avec un « mot de passe d’application ».

## 1. Installer

Copiez le dossier du projet sur le serveur, puis :

```bash
cd uca-centres
./setup.sh
```

Le premier lancement crée le fichier `.env` avec ses secrets, puis s’arrête. Ouvrez `.env` (`nano .env`) et remplissez les sections 1 à 4 ; chaque réglage y est expliqué :

| Réglage | Exemple |
| --- | --- |
| `UCA_PUBLIC_URL` | `https://centres.uca.ac.ma` |
| `UCA_SMTP_HOST`, `UCA_SMTP_PORT`, `UCA_SMTP_USER`, `UCA_SMTP_PASSWORD` | `smtp.gmail.com`, `587`, l’adresse d’envoi, son mot de passe d’application |
| `UCA_MAIL_FROM` | la même adresse d’envoi |
| `UCA_ADMIN_EMAIL` | l’adresse @uca.ac.ma de la personne qui administrera le portail |

Relancez `./setup.sh`. Il construit et démarre le portail (quelques minutes la première fois), crée le compte administrateur, puis se termine par une vérification :

```
  ✓ Base de données : connectée, structure à jour
  ✓ Adresse publique : https://centres.uca.ac.ma
  ✓ E-mails : serveur smtp.gmail.com:587 joignable, identifiants acceptés
  ✓ Administrateur : prenom.nom@uca.ac.ma
```

« ✓ » : en ordre. « ! » : le portail fonctionne mais le point est à régler avant l’ouverture au public. « ✗ » : à corriger. Le message dit quoi faire.

Le mot de passe initial de l’administrateur est la valeur `UCA_ADMIN_PASSWORD` de `.env`. À la première connexion, l’administrateur le remplace depuis **Mon compte**.

## 2. Activer le HTTPS

Choisissez le cas qui correspond au serveur.

**Aucun serveur web n’est installé** (les ports 80 et 443 sont libres). Dans `.env`, retirez le `#` devant `COMPOSE_PROFILES=https`, puis relancez `./setup.sh`. Le certificat Let’s Encrypt est obtenu et renouvelé automatiquement. Les ports 80 et 443 doivent être ouverts dans le pare-feu.

**Un serveur web existe déjà (nginx, Apache).** Le portail l’attend sur `127.0.0.1:3200` (réglable avec `UCA_PORT`). Ajoutez un site qui le relaie, avec le certificat habituel du serveur :

nginx :

```nginx
server {
    server_name centres.uca.ac.ma;
    listen 443 ssl;
    # ssl_certificate … ; ssl_certificate_key … ;
    client_max_body_size 60m;   # vidéos et rapports jusqu’à 50 Mo

    location / {
        proxy_pass http://127.0.0.1:3200;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
    }
}
```

Apache (modules `proxy`, `proxy_http`, `headers`) :

```apache
<VirtualHost *:443>
    ServerName centres.uca.ac.ma
    # SSLEngine on ; SSLCertificateFile … ; SSLCertificateKeyFile … ;
    ProxyPreserveHost On
    ProxyPass / http://127.0.0.1:3200/
    ProxyPassReverse / http://127.0.0.1:3200/
    RequestHeader set X-Forwarded-Proto "https"
    LimitRequestBody 62914560
</VirtualHost>
```

Les en-têtes `X-Forwarded-*` permettent au portail de connaître l’adresse de chaque visiteur. Sans eux, la limite de tentatives de connexion s’appliquerait à tous les visiteurs à la fois.

## 3. Vérifier l’envoi des e-mails

```bash
docker compose exec portal php artisan centres:verifier --email=prenom.nom@uca.ac.ma
```

Un e-mail d’essai part vers cette adresse. Le portail n’envoie des e-mails qu’aux adresses @uca.ac.ma.

## 4. Mettre à jour

1. Sauvegardez d’abord : `./sauvegarder.sh` (voir ci-dessous).
2. Remplacez les fichiers du projet par la nouvelle version **en gardant `.env` et le dossier `sauvegardes`**.
3. Lancez `./setup.sh`.

La structure de la base est mise à jour automatiquement. Les centres, leurs fiches, les annonces, les comptes et leurs mots de passe, ainsi que les fichiers déposés, sont conservés tels quels : les 15 centres de l’Université ne sont chargés que dans un portail qui n’a encore aucun centre, c’est-à-dire à la première installation.

Les personnes connectées devront se reconnecter.

N’utilisez jamais `docker compose down -v` : l’option `-v` efface la base et les fichiers déposés.

## 5. Sauvegarder et restaurer

```bash
./sauvegarder.sh
```

Le script crée `sauvegardes/AAAA-MM-JJ_HHMM/` avec la base, les fichiers déposés et une copie de `.env`, et garde les 14 dernières sauvegardes. Pour une sauvegarde chaque nuit à 2 h, ajoutez cette ligne avec `crontab -e` :

```
0 2 * * * /chemin/vers/uca-centres/sauvegarder.sh >/dev/null
```

Copiez régulièrement le dossier `sauvegardes` hors du serveur. Il contient des mots de passe : gardez-le en lieu sûr.

Pour restaurer, éventuellement sur un nouveau serveur :

```bash
cp sauvegardes/AAAA-MM-JJ_HHMM/env .env     # avant le premier ./setup.sh sur un nouveau serveur
./setup.sh
gunzip -c sauvegardes/AAAA-MM-JJ_HHMM/base.sql.gz \
  | docker compose exec -T database sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" "$MYSQL_DATABASE"'
docker compose exec -T portal tar -xzf - -C storage/app < sauvegardes/AAAA-MM-JJ_HHMM/fichiers.tar.gz
docker compose exec -T portal chown -R www-data:www-data storage/app
```

## Commandes utiles

| Pour… | Commande |
| --- | --- |
| Vérifier la configuration | `docker compose exec portal php artisan centres:verifier` |
| Voir les journaux | `docker compose logs -f portal` |
| Arrêter le portail | `docker compose down` (les données sont conservées) |
| Redémarrer | `./setup.sh` |
| Lire les e-mails de test (sans SMTP) | `http://127.0.0.1:8026` sur le serveur, par exemple via `ssh -L 8026:127.0.0.1:8026 serveur` |

Le portail redémarre seul après un redémarrage du serveur, si Docker démarre au boot (`sudo systemctl enable docker`).

## En cas de problème

| Symptôme | Que faire |
| --- | --- |
| `./setup.sh` s’arrête sur « Le démarrage a échoué » | `docker compose logs portal` montre la cause. |
| Les liens des e-mails pointent vers `127.0.0.1` | Renseignez `UCA_PUBLIC_URL` dans `.env`, puis relancez `./setup.sh`. |
| Aucun e-mail n’arrive | Lancez la vérification avec `--email=…`. Le message indique si le serveur SMTP refuse les identifiants. Pour Gmail, il faut un mot de passe d’application. |
| « Fichier trop volumineux » au dépôt d’une vidéo | Augmentez `client_max_body_size` (nginx) ou `LimitRequestBody` (Apache). |
| Le port 3200 est déjà pris | Changez `UCA_PORT` dans `.env`, et dans la configuration du serveur web. |
| Mot de passe administrateur perdu | « Mot de passe oublié » sur la page de connexion. Il faut que l’envoi d’e-mails fonctionne. |

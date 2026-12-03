# Portail des centres thématiques de l’UCA

Le dépôt réunit le frontend React de `front_Centres_partage.zip` et l’API Laravel 12 de `Back_centres_partage.zip`. Apache sert les pages React, l’API Sanctum et les fichiers sur la même origine. MySQL 8.4 stocke les données du portail.

## Démarrage local

Démarrer Docker Desktop, ouvrir PowerShell dans ce dossier et exécuter `./setup.ps1 -Demo`. Omettre `-Demo` pour créer uniquement le premier compte administrateur. Le script génère le fichier local `.env` au premier démarrage et conserve ses valeurs aux démarrages suivants.

| Espace | Adresse locale |
| --- | --- |
| Site public | http://127.0.0.1:3200/ |
| Administration | http://127.0.0.1:3200/admin |
| Espace responsable | http://127.0.0.1:3200/espace-centre |
| Courriels de test | http://127.0.0.1:8026/ |

Le premier compte est `admin.demo@uca.ac.ma`. Son mot de passe initial est la valeur de `UCA_ADMIN_PASSWORD` dans `.env`. Depuis **Administration → Comptes**, créer un responsable et lui attribuer un centre. Le courriel d’invitation arrive dans Mailpit. Le lien ouvre la page de création de mot de passe de ce portail.

Si l’instance a été vérifiée avec le compte `responsable.demo@uca.ac.ma`, son mot de passe de démonstration se trouve dans `UCA_RESPONSABLE_PASSWORD` dans le même fichier.

Les courriels sont capturés par Mailpit en local. Les volumes Docker `mysql`, `uploads`, `videos`, `logos` et `mail` conservent la base, les pièces jointes, les vidéos, les logos et la boîte de test après un arrêt. Pour arrêter le portail, exécuter `docker compose stop`. Pour le relancer après une modification, exécuter `./setup.ps1`.

## Préparer et soumettre une fiche

L’éditeur enregistre automatiquement les sections de texte. Les formulaires des axes, membres, doctorants et annonces, ainsi que les envois de fichiers, ont un bouton d’enregistrement explicite. L’interface indique l’état de la sauvegarde. La dernière section ouverte est mémorisée par compte et par centre dans le navigateur. En cas de conflit ou d’échec, la saisie de texte en attente est conservée dans l’onglet.

La liste de vérification mène aux champs ou sections obligatoires. L’aperçu s’ouvre dans un nouvel onglet après enregistrement de la section en cours. Il est réservé à l’administration et aux responsables affectés au centre. Il présente le dossier enregistré dans le format public et signale les pièces visibles. En cas de mise à jour pendant la consultation, la fiche doit être prévisualisée à nouveau avant l’envoi.

Dans **Informations générales**, une vidéo de présentation facultative peut être ajoutée en MP4 ou WebM, jusqu’à 50 Mo, avec une transcription facultative. Elle se lit dans l’aperçu privé, sous l’en-tête. Le site public sert uniquement la vidéo de la version validée et affichée.

Le logo facultatif (PNG ou JPEG, 2 Mo et 2 048 px maximum par côté) se règle dans la même section. L’option de couleur applique un accent discret dans l’en-tête à partir de la teinte détectée. Le logo et ce réglage suivent la validation du dossier.

## Vérification

Les tests Laravel utilisent un conteneur MySQL de test avec un volume temporaire, séparé de la base du portail.

```powershell
docker compose --profile test up -d --wait database-test
docker compose --profile test run --rm --no-deps -e APP_ENV=testing -e DB_HOST=database-test -e DB_DATABASE=centres_uca_test -e CACHE_STORE=array -e SESSION_DRIVER=array -e MAIL_MAILER=array portal vendor/bin/phpunit
docker compose --profile test stop database-test
```

Pour le développement React, laisser le portail Docker démarré et lancer les commandes suivantes. Vite relaie l’API et les fichiers vers Laravel sur le port 3200. Le serveur Hono de l’archive est conservé dans `frontend/apps/server` comme source d’origine.

```powershell
pnpm --dir frontend --filter "client..." install --frozen-lockfile
pnpm --dir frontend --filter client dev
```

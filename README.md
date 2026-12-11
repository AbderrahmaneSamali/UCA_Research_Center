# Portail des centres thématiques de l’UCA

Le dépôt réunit le frontend React de `front_Centres_partage.zip` et l’API Laravel 12 de `Back_centres_partage.zip`. Apache sert les pages React, l’API Sanctum et les fichiers sur la même origine. MySQL 8.4 stocke les données du portail.

**Mise en ligne sur un serveur : voir [DEPLOIEMENT.md](DEPLOIEMENT.md).**

## Démarrage local

Démarrer Docker, ouvrir un terminal dans ce dossier et exécuter `./setup.ps1 -Local` (Windows) ou `./setup.sh --local` (Linux, macOS) pour un essai sur cet ordinateur. Le script crée le premier compte administrateur, puis les centres thématiques de l’Université et les comptes de leurs coordonnateurs (`CentresUcaSeeder`, voir plus bas). Il crée `.env` à partir de `.env.example` au premier démarrage, en générant ses secrets, puis conserve ce fichier aux démarrages suivants. Il se termine par `php artisan centres:verifier`, qui signale ce qui reste à configurer.

| Espace | Adresse locale |
| --- | --- |
| Site public | http://127.0.0.1:3200/ |
| Administration | http://127.0.0.1:3200/admin |
| Espace responsable | http://127.0.0.1:3200/espace-centre |
| Courriels de test | http://127.0.0.1:8026/ |

Le premier compte est `admin.demo@uca.ac.ma`. Son mot de passe initial est la valeur de `UCA_ADMIN_PASSWORD` dans `.env`. Depuis **Administration → Comptes**, créer un responsable et lui attribuer un centre. Il reçoit par e-mail son adresse de connexion et un mot de passe robuste, généré une seule fois ; la case « Envoyer les identifiants par e-mail maintenant » permet de créer le compte sans rien envoyer. Les comptes encore sans mot de passe reçoivent leurs identifiants depuis la même page, un par un (« Envoyer les identifiants » sur la ligne du compte) ou en groupe (bouton « Envoyer les identifiants (N) » en haut de la page, qui liste les comptes à cocher). Il peut ensuite le changer depuis **Mon compte**, ou le réinitialiser avec « Mot de passe oublié ». Un compte déjà actif à qui l’on confie un nouveau centre, depuis **Comptes** ou depuis la fiche du centre, reçoit un e-mail qui le lui annonce, sans mot de passe. Un administrateur peut aussi être responsable de centres : il les retrouve sous **Mes centres**. Pour un doctorant, seuls le nom et le prénom sont obligatoires. La page **Administration → Liens** regroupe par rubrique les adresses des pages principales (connexion, mot de passe oublié, site public, administration, espace responsable) : on peut les copier, les ouvrir, les réordonner, en ajouter d’autres, et rétablir celles qui ont été supprimées.

## Centres et coordonnateurs

`backend/database/seeders/data/centres-uca.json` contient les quinze centres thématiques de l’Université et leurs coordonnateurs. `php artisan db:seed --class=CentresUcaSeeder --force` :

- crée chaque centre manquant et un compte responsable pour son coordonnateur, **sans mot de passe et sans e-mail** : l’administration envoie les identifiants quand elle le décide ;
- remplit et publie les fiches reprises de l’ancien portail (Eau, Ressources naturelles et développement durable, Mer et littoral, D2T-M) et celle du CRIA (projet scientifique 2026–2030) ; les autres centres restent en brouillon, à compléter par leur responsable ;
- supprime les centres, annonces et comptes de démonstration des versions précédentes.

Il peut être relancé : une fiche qu’un responsable a pu modifier n’est jamais remplacée, et un compte existant garde son mot de passe. `setup.sh` et `setup.ps1` ne le lancent toutefois que sur un portail sans aucun centre (`php artisan centres:importer`) : une mise à jour du portail en service ne touche ni aux centres, ni aux annonces, ni aux comptes. Le coordonnateur du centre « Sahara » n’a pas d’adresse `@uca.ac.ma` : son compte est à créer à la main.

Les e-mails partent par le serveur SMTP défini dans `.env` (`UCA_SMTP_HOST`, `UCA_SMTP_PORT`, `UCA_SMTP_USER`, `UCA_SMTP_PASSWORD`, `UCA_MAIL_FROM`, `UCA_MAIL_FROM_NAME`). Sans ces variables, ils sont capturés par Mailpit. Seules les adresses `@uca.ac.ma` peuvent avoir un compte, et aucun e-mail ne part vers une autre adresse. Les liens des e-mails pointent vers `UCA_PUBLIC_URL` : à définir avec l’adresse publique lors du déploiement, sinon ils pointent vers `http://127.0.0.1`.

Les volumes Docker `mysql`, `uploads`, `videos`, `logos`, `portraits` et `mail` conservent la base, les pièces jointes, les vidéos, les logos, les photos de la direction des centres et la boîte de test après un arrêt. Pour arrêter le portail, exécuter `docker compose stop`. Pour le relancer après une modification, exécuter `./setup.ps1` ou `./setup.sh`. `./sauvegarder.sh` sauvegarde la base, les fichiers déposés et `.env`.

## Préparer et soumettre une fiche

L’éditeur enregistre automatiquement les sections de texte. Les formulaires des axes, membres, doctorants et annonces, ainsi que les envois de fichiers, ont un bouton d’enregistrement explicite. L’interface indique l’état de la sauvegarde. La dernière section ouverte est mémorisée par compte et par centre dans le navigateur. En cas de conflit ou d’échec, la saisie de texte en attente est conservée dans l’onglet.

La liste de vérification mène aux champs ou sections obligatoires. L’aperçu s’ouvre dans un nouvel onglet après enregistrement de la section en cours. Il est réservé à l’administration et aux responsables affectés au centre. Il présente le dossier enregistré dans le format public et signale les pièces visibles. En cas de mise à jour pendant la consultation, la fiche doit être prévisualisée à nouveau avant l’envoi.

Dans **Informations générales**, une vidéo de présentation facultative peut être ajoutée en MP4 ou WebM, jusqu’à 50 Mo, avec une transcription facultative. Elle se lit dans l’aperçu privé, sous l’en-tête. Le site public sert uniquement la vidéo de la version validée et affichée.

Le logo facultatif (PNG ou JPEG, 2 Mo et 2 048 px maximum par côté) se règle dans la même section. L’option de couleur applique un accent discret dans l’en-tête à partir de la teinte détectée. Le logo et ce réglage suivent la validation du dossier.

L’en-tête de chaque fiche publique présente la direction du centre : le coordonnateur ou la coordonnatrice inscrit pour ce centre dans `backend/database/seeders/data/centres-uca.json`, retrouvé par l’adresse ou l’acronyme du centre. La même section permet d’ajouter sa photo (JPEG ou PNG, 2 Mo maximum, 160 px minimum par côté), affichée en cercle à côté de son nom ; sans photo, ses initiales la remplacent. La photo suit, elle aussi, la validation du dossier.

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

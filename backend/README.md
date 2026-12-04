# Back_centres — API des centres thématiques (Université Cadi Ayyad)

API Laravel 12 + MySQL utilisée par le frontend React `front_Centres`.

- **Site public** : liste et fiches des centres (uniquement la version validée), annonces.
- **Espace admin** : création des comptes (invitation par email), gestion des centres, validation des fiches, modération des annonces.
- **Espace responsable** : saisie de la fiche du centre en 9 sections, soumission à l'admin, publication d'annonces.

## Installation

Prérequis : PHP 8.2 ou plus (extensions pdo_mysql, mbstring, fileinfo, gd), Composer 2, MySQL 8 (ou MariaDB 10.6+).

```bash
cd Back_centres
composer install
cp .env.example .env
php artisan key:generate

# créer la base (adapter utilisateur et mot de passe dans .env)
mysql -u root -p -e "CREATE DATABASE centres_uca CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

php artisan migrate --seed      # tables + admin + 2 centres et 3 annonces importés du frontend
php artisan storage:link        # rend les fichiers envoyés (images, CV, rapports) accessibles
php artisan serve               # http://localhost:8000
```

Le compte administrateur est défini dans `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`). Changez le mot de passe après la première connexion.

Côté frontend, dans `front_Centres/apps/client/.env` :

```env
VITE_API_URL=http://localhost:8000/api
```

## Emails

Par défaut `MAIL_MAILER=log` : les emails (invitations, mot de passe oublié, notifications) sont écrits dans
`storage/logs/laravel.log`. Le lien « Créer mon mot de passe » s'y trouve.

Pour les voir dans une vraie boîte de réception de test, installer [Mailpit](https://mailpit.axllent.org), puis :

```env
MAIL_MAILER=smtp
MAIL_HOST=127.0.0.1
MAIL_PORT=1025
```

Interface Mailpit : http://localhost:8025. Pour la production, renseigner le SMTP de l'université.

## Parcours d'un compte responsable

1. L'admin crée le compte (nom, email, centre(s)) : **aucun mot de passe n'est saisi**.
2. Un email part avec un lien valable 48 h (`INVITATION_EXPIRE`) vers `FRONTEND_URL/creer-mot-de-passe?token=…&email=…`.
3. Le responsable choisit son mot de passe (10 caractères minimum, majuscule, minuscule, chiffre) et le compte est activé.
4. Lien expiré : l'admin clique sur « Renvoyer l'invitation », ou la personne utilise « Mot de passe oublié » (une nouvelle invitation part automatiquement si le compte n'a jamais été activé).

## Circuit de validation d'une fiche

```
brouillon ──(responsable : Soumettre)──► soumis ──(admin : Valider)──► valide  →  publiée sur le site
    ▲                                       │
    │                                       └──(admin : Demander des modifications + commentaire)──► en_revision
    └──(responsable : Modifier ma fiche)── soumis / valide                                              │
                                                                                                         └─► modifiable
```

- Le responsable modifie la fiche en `brouillon` ou en `en_revision`. Elle est verrouillée en `soumis` et `valide`.
- À la validation, une copie figée de la fiche est enregistrée (`centres.version_publiee`) : c'est elle que voit le public.
  Les modifications suivantes n'apparaissent qu'après une nouvelle validation.
- Les **annonces** d'un responsable sont envoyées à l'administration et ne paraissent sur le site qu'après validation (page Admin › Annonces : valider, ou refuser avec un motif). Une annonce modifiée repasse en validation ; le responsable est prévenu par e-mail. Un admin qui gère un centre publie directement et peut masquer une annonce publiée.

## Données d'une fiche (repris de l'ancienne application)

| Section | Champs |
| --- | --- |
| 1. Présentation | nom du centre, présentation brève, domaine scientifique, ambition scientifique, valeur ajoutée, contribution Université / territoire |
| 2. Projet fédérateur | texte (≈ 120 mots) |
| 3. Axes / équipes | intitulé, objectifs, problématiques, coordinateurs (nom, prénom, grade, établissement, expertise) |
| 4. Membres par axe | nom, prénom, grade, établissement, laboratoire, statut (permanent / associé), email, lien Open Research, CV PDF, axe principal + axes secondaires |
| 5. Doctorants | nom, prénom, sujet de thèse, date de 1ʳᵉ inscription, directeur, co-directeur, établissement d'inscription, laboratoire |
| 6. Compétences | domaines d'expertise, compétences scientifiques, savoir-faire, services et prestations |
| 7. Partenariats | lignes de type académiques / socio-économiques / réseaux et consortiums |
| 8. Annonces | type, titre, résumé, description, photo, date, lieu, lien, brouillon / publiée |
| 9. Rapport | titre, description, PDF |

Champs gérés par l'admin à la création : slug (adresse de la page), acronyme, descripteur, couleur d'accent, ordre, responsables.
Le responsable peut modifier les mots-clés, le résumé et l'image de couverture.

## Points d'entrée de l'API (préfixe `/api`)

Authentification par jeton : en-tête `Authorization: Bearer <token>` renvoyé par `/auth/login`.

**Public**

| Méthode | URL | Rôle |
| --- | --- | --- |
| GET | `/centres` | centres publiés + statistiques globales |
| GET | `/centres/{slug}` | fiche publiée + 6 dernières annonces |
| GET | `/annonces?type=&centre=&q=&page=` | annonces publiées |
| GET | `/annonces/{slug}` | une annonce |

**Authentification** — `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/check-token`,
`POST /auth/reset-password` (création ou réinitialisation), `GET /auth/me`, `POST /auth/logout`, `PUT /auth/profile`, `PUT /auth/password`.

**Espace centre** (`/espace`, responsable du centre ou admin)

| Méthode | URL |
| --- | --- |
| GET | `/espace/centres`, `/espace/centres/{id}` |
| PUT | `/espace/centres/{id}/identite`, `/presentation`, `/projet-federateur`, `/competences`, `/partenariats` |
| POST | `/espace/centres/{id}/image`, `/rapport` (multipart) |
| POST | `/espace/centres/{id}/soumettre`, `/reouvrir` |
| POST / PUT / DELETE | `/espace/centres/{id}/axes`, `/espace/axes/{axe}` |
| POST / POST / DELETE | `/espace/centres/{id}/membres`, `/espace/membres/{membre}` (multipart, CV) |
| POST / PUT / DELETE | `/espace/centres/{id}/doctorants`, `/espace/doctorants/{doctorant}` |
| GET / POST / POST / DELETE | `/espace/centres/{id}/annonces`, `/espace/annonces/{annonce}` (multipart, photo) |

**Administration** (`/admin`, admin uniquement)

| Méthode | URL |
| --- | --- |
| GET | `/admin/dashboard` |
| GET / POST / GET / PUT / DELETE | `/admin/users`, `/admin/users/{id}` |
| POST | `/admin/users/{id}/invitation` (renvoyer l'invitation) |
| GET / POST / GET / PUT / DELETE | `/admin/centres`, `/admin/centres/{id}` |
| PUT | `/admin/centres/{id}/statut` (`valide`, `en_revision` + commentaire…) |
| POST | `/admin/centres/{id}/depublier` |
| GET / PUT | `/admin/annonces`, `/admin/annonces/{id}/visibilite` |

## Tests

```bash
php artisan test
```

Les tests utilisent SQLite en mémoire et couvrent l'invitation par email, la création du mot de passe,
les droits d'accès et le circuit saisie → soumission → validation → publication.

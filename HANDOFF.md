# UCA research centres checkpoint

Git tag `uca-demo-checkpoint`. This snapshot uses the two shared source archives as its base. The working app uses React, TypeScript and Vite on the frontend, Laravel 12 and Sanctum on the backend, and MySQL 8.4 in Docker Compose. Apache serves the frontend, API and media on one origin. Mailpit captures local email.

## Continue on the existing computer

Open `C:\Users\LENOVO\Desktop\UCA` as the project folder. The existing MySQL data and media live in the Docker Compose volumes. The local `.env` holds the administrator's credentials and the app's settings.

| Entry point | Local URL |
| --- | --- |
| Public site | http://127.0.0.1:3200/ |
| Admin | http://127.0.0.1:3200/admin |
| Responsable | http://127.0.0.1:3200/espace-centre |
| Mailpit | http://127.0.0.1:8026/ |

The administrator account is `UCA_ADMIN_EMAIL` in `.env`, with the password `UCA_ADMIN_PASSWORD`. The fifteen thematic research centres and their coordinators' responsable accounts come from `CentresUcaSeeder` (see README). Those accounts have no password until an administrator sends their credentials from **Administration → Comptes**.

## Start from the portable ZIP

Extract the ZIP and open its `uca-centres` folder. With Docker Desktop running, execute these commands in PowerShell:

```powershell
./setup.ps1 -Local
```

The setup generates a new local `.env`, initializes the admin account and loads the centres and coordinator accounts without sending any email. Leave the SMTP settings empty for a local copy, so that any email sent while testing is captured by Mailpit. The live database on the original computer is separate from this portable copy.

## Current workflows

- Responsables fill their dossier, autosave text sections, resume the last section in the same browser, and follow the checklist to missing fields. Conflicting saves keep the user's draft visible. Files and collection forms use explicit save buttons.
- **Aperçu avant envoi** saves pending text, opens a private preview in a new tab, and preserves the editor tab. Submission checks that the preview is current. The public site reads the last approved snapshot.
- **Informations générales** contains the optional centre logo and introduction video. A colour detected from the logo can be turned on or off for small header accents. The video appears below the centre header, with an optional transcript. Draft assets use signed preview links. Public media serves the approved version.

## Where to work

| Area | Location |
| --- | --- |
| Active React app | `frontend/apps/client` |
| Responsable editor and preview | `frontend/apps/client/src/pages/espace` |
| Public centre layout | `frontend/apps/client/src/pages/research/CenterDetailPage.tsx` |
| Laravel API and migrations | `backend/routes/api.php`, `backend/app`, `backend/database/migrations` |
| Dossier revisions, snapshots and protected media | `backend/app/Support/DossierRevision.php`, `CentreSerializer.php`, `MediaCentre.php` |
| Runtime and local setup | `compose.yaml`, `Dockerfile`, `setup.ps1` |

The `frontend/apps/server` Hono directory is part of the original frontend scaffold. Runtime changes belong in Laravel. The template guide under `frontend/AGENTS.md` describes that historical scaffold. The root `README.md` documents the active React/Laravel/MySQL workflow and test commands.

## Verified at checkpoint

The TypeScript check, 37 frontend tests and 7 Laravel tests against MySQL passed. Browser checks covered autosave, checklist focus, preview in a separate tab, video playback, and the logo colour on desktop and mobile. Any hosted deployment and real university email require separate configuration.

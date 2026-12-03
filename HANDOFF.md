# UCA research centres checkpoint

Git tag `uca-demo-checkpoint`. This snapshot uses the two shared source archives as its base. The working app uses React, TypeScript and Vite on the frontend, Laravel 12 and Sanctum on the backend, and MySQL 8.4 in Docker Compose. Apache serves the frontend, API and media on one origin. Mailpit captures local email.

## Continue on the existing computer

Open `C:\Users\LENOVO\Desktop\UCA` as the project folder. The existing MySQL data and media live in the Docker Compose volumes. The local `.env` holds the credentials for the demo accounts and the app.

| Entry point | Local URL |
| --- | --- |
| Public site | http://127.0.0.1:3200/ |
| Admin | http://127.0.0.1:3200/admin |
| Responsable | http://127.0.0.1:3200/espace-centre |
| Private Oasis demo editor | http://127.0.0.1:3200/espace-centre/7?section=general |
| Private Oasis demo preview | http://127.0.0.1:3200/espace-centre/7/apercu?section=general |
| Mailpit | http://127.0.0.1:8026/ |

The demo accounts are `admin.demo@uca.ac.ma` and `responsable.demo@uca.ac.ma`. Their passwords are read from `UCA_ADMIN_PASSWORD` and `UCA_RESPONSABLE_PASSWORD` in the existing local `.env`. The Oasis demo centre, its announcement, logo and video are private drafts.

## Start from the portable ZIP

Extract the ZIP and open its `uca-centres` folder. With Docker Desktop running, execute these commands in PowerShell:

```powershell
./setup.ps1 -Demo
node demo/create-draft.mjs
```

The setup generates a new local `.env` and initializes the admin account. The second command recreates the fictional Oasis dossier, including its logo, video and draft announcement, and prints its editor URL. It can be opened as the admin. To exercise the responsable workspace on a fresh copy, create a demo responsable from **Administration → Comptes**, assign the Oasis centre, and sign in with the generated password from the email captured by Mailpit. The live database on the original computer is separate from this portable fixture.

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

The TypeScript check, 37 frontend tests and 7 Laravel tests against MySQL passed. Browser checks covered autosave, checklist focus, preview in a separate tab, video playback, and the logo colour on desktop and mobile. The private demo remains unpublished. Any hosted deployment and real university email require separate configuration.

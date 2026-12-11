<?php

use App\Http\Controllers\Admin\AnnonceAdminController;
use App\Http\Controllers\Admin\CentreAdminController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\LienAdminController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\CentreMediaController;
use App\Http\Controllers\Espace\AnnonceController;
use App\Http\Controllers\Espace\AxeController;
use App\Http\Controllers\Espace\CentreEspaceController;
use App\Http\Controllers\Espace\DoctorantController;
use App\Http\Controllers\Espace\MembreController;
use App\Http\Controllers\Public\AnnoncePublicController;
use App\Http\Controllers\Public\CentrePublicController;
use App\Http\Middleware\VerrouillerDossier;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Site public (lecture seule) — préfixe /api
|--------------------------------------------------------------------------
*/
Route::get('/centres', [CentrePublicController::class, 'index']);
Route::get('/centres/{slug}', [CentrePublicController::class, 'show']);
Route::get('/centres/{centre}/{media}/{fichier}', [CentreMediaController::class, 'publique'])
    ->whereIn('media', ['video', 'logo', 'portrait'])->where('fichier', '[a-zA-Z0-9]{40}\.(mp4|webm|png|jpg)')->name('centres.media.public');
Route::get('/apercu/centres/{centre}/{media}/{fichier}', [CentreMediaController::class, 'apercu'])
    ->whereIn('media', ['video', 'logo', 'portrait'])->where('fichier', '[a-zA-Z0-9]{40}\.(mp4|webm|png|jpg)')
    ->middleware('signed:relative')->name('centres.media.apercu');
Route::get('/annonces', [AnnoncePublicController::class, 'index']);
Route::get('/annonces/{slug}', [AnnoncePublicController::class, 'show']);

/*
|--------------------------------------------------------------------------
| Authentification
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::middleware('throttle:auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/check-token', [AuthController::class, 'checkToken']);
        // Sert à la fois à créer le mot de passe (invitation) et à le réinitialiser.
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::put('/profile', [AuthController::class, 'updateProfile']);
        Route::put('/password', [AuthController::class, 'changePassword']);
    });
});

/*
|--------------------------------------------------------------------------
| Espace de gestion d'un centre (responsable du centre ou admin)
| Les droits fins sont vérifiés par App\Policies\CentrePolicy.
| Les envois de fichiers utilisent POST (multipart/form-data).
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:sanctum', 'role:admin,responsable'])->prefix('espace')->group(function () {
    Route::get('/centres', [CentreEspaceController::class, 'index']);
    Route::get('/centres/{centre}', [CentreEspaceController::class, 'show']);
    Route::get('/centres/{centre}/apercu', [CentreEspaceController::class, 'apercu']);

    Route::put('/centres/{centre}/identite', [CentreEspaceController::class, 'updateIdentite'])->middleware(VerrouillerDossier::class . ':general');
    Route::post('/centres/{centre}/image', [CentreEspaceController::class, 'updateImage'])->middleware(VerrouillerDossier::class . ':general');
    Route::post('/centres/{centre}/video', [CentreEspaceController::class, 'updateVideoIntro'])->middleware(VerrouillerDossier::class . ':general');
    Route::delete('/centres/{centre}/video', [CentreEspaceController::class, 'removeVideoIntro'])->middleware(VerrouillerDossier::class . ':general');
    Route::post('/centres/{centre}/logo', [CentreEspaceController::class, 'updateLogo'])->middleware(VerrouillerDossier::class . ':general');
    Route::delete('/centres/{centre}/logo', [CentreEspaceController::class, 'removeLogo'])->middleware(VerrouillerDossier::class . ':general');
    Route::post('/centres/{centre}/portrait', [CentreEspaceController::class, 'updatePortrait'])->middleware(VerrouillerDossier::class . ':general');
    Route::delete('/centres/{centre}/portrait', [CentreEspaceController::class, 'removePortrait'])->middleware(VerrouillerDossier::class . ':general');
    Route::put('/centres/{centre}/presentation', [CentreEspaceController::class, 'updatePresentation'])->middleware(VerrouillerDossier::class . ':presentation');
    Route::put('/centres/{centre}/projet-federateur', [CentreEspaceController::class, 'updateProjetFederateur'])->middleware(VerrouillerDossier::class . ':projet');
    Route::put('/centres/{centre}/competences', [CentreEspaceController::class, 'updateCompetences'])->middleware(VerrouillerDossier::class . ':competences');
    Route::put('/centres/{centre}/partenariats', [CentreEspaceController::class, 'updatePartenariats'])->middleware(VerrouillerDossier::class . ':partenariats');
    Route::post('/centres/{centre}/rapport', [CentreEspaceController::class, 'updateRapport'])->middleware(VerrouillerDossier::class . ':rapport');
    Route::post('/centres/{centre}/soumettre', [CentreEspaceController::class, 'soumettre'])->middleware(VerrouillerDossier::class . ':soumission');
    Route::post('/centres/{centre}/reouvrir', [CentreEspaceController::class, 'reouvrir'])->middleware(VerrouillerDossier::class);

    Route::post('/centres/{centre}/axes', [AxeController::class, 'store'])->middleware(VerrouillerDossier::class);
    Route::put('/centres/{centre}/axes/ordre', [AxeController::class, 'reorder'])->middleware(VerrouillerDossier::class);
    Route::put('/axes/{axe}', [AxeController::class, 'update'])->middleware(VerrouillerDossier::class);
    Route::delete('/axes/{axe}', [AxeController::class, 'destroy'])->middleware(VerrouillerDossier::class);

    Route::post('/centres/{centre}/membres', [MembreController::class, 'store'])->middleware(VerrouillerDossier::class);
    Route::post('/membres/{membre}', [MembreController::class, 'update'])->middleware(VerrouillerDossier::class);
    Route::delete('/membres/{membre}', [MembreController::class, 'destroy'])->middleware(VerrouillerDossier::class);

    Route::post('/centres/{centre}/doctorants', [DoctorantController::class, 'store'])->middleware(VerrouillerDossier::class);
    Route::put('/doctorants/{doctorant}', [DoctorantController::class, 'update'])->middleware(VerrouillerDossier::class);
    // Multipart, for a photo: PHP reads files only from POST requests.
    Route::post('/doctorants/{doctorant}', [DoctorantController::class, 'update'])->middleware(VerrouillerDossier::class);
    Route::delete('/doctorants/{doctorant}', [DoctorantController::class, 'destroy'])->middleware(VerrouillerDossier::class);

    Route::get('/centres/{centre}/annonces', [AnnonceController::class, 'index']);
    Route::post('/centres/{centre}/annonces', [AnnonceController::class, 'store']);
    Route::post('/annonces/{annonce}', [AnnonceController::class, 'update']);
    Route::delete('/annonces/{annonce}', [AnnonceController::class, 'destroy']);
});

/*
|--------------------------------------------------------------------------
| Administration
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
    Route::get('/dashboard', DashboardController::class);

    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::get('/users/{user}', [UserController::class, 'show']);
    Route::put('/users/{user}', [UserController::class, 'update']);
    Route::delete('/users/{user}', [UserController::class, 'destroy']);
    Route::post('/users/acces', [UserController::class, 'envoyerAccesGroupe']);
    Route::post('/users/{user}/acces', [UserController::class, 'envoyerAcces']);

    Route::get('/centres', [CentreAdminController::class, 'index']);
    Route::post('/centres', [CentreAdminController::class, 'store']);
    Route::get('/centres/{centre}', [CentreAdminController::class, 'show']);
    Route::put('/centres/{centre}', [CentreAdminController::class, 'update'])->middleware(VerrouillerDossier::class);
    Route::delete('/centres/{centre}', [CentreAdminController::class, 'destroy'])->middleware(VerrouillerDossier::class);
    Route::put('/centres/{centre}/statut', [CentreAdminController::class, 'updateStatut'])->middleware(VerrouillerDossier::class);
    Route::post('/centres/{centre}/depublier', [CentreAdminController::class, 'depublier'])->middleware(VerrouillerDossier::class);

    Route::get('/annonces', [AnnonceAdminController::class, 'index']);
    Route::put('/annonces/{annonce}/visibilite', [AnnonceAdminController::class, 'updateVisibilite']);
    Route::put('/annonces/{annonce}/decision', [AnnonceAdminController::class, 'decision']);

    Route::get('/liens', [LienAdminController::class, 'index']);
    Route::post('/liens', [LienAdminController::class, 'store']);
    Route::post('/liens/principaux', [LienAdminController::class, 'retablir']);
    Route::put('/liens/{lien}', [LienAdminController::class, 'update']);
    Route::delete('/liens/{lien}', [LienAdminController::class, 'destroy']);
    Route::post('/liens/{lien}/deplacer', [LienAdminController::class, 'deplacer']);
});

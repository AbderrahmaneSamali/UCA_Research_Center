<?php

namespace App\Support;

use App\Models\Centre;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

enum MediaCentre: string
{
    case Video = 'video';
    case Logo = 'logo';
    case Portrait = 'portrait';

    public function fichierCourant(Centre $centre): ?string
    {
        return match ($this) {
            self::Video => $centre->video_intro_fichier,
            self::Logo => $centre->logo_fichier,
            self::Portrait => $centre->portrait_fichier,
        };
    }

    public function projection(Centre $centre, bool $apercu = false): ?array
    {
        $fichier = $this->fichierCourant($centre);
        if ($fichier === null) {
            return null;
        }

        $params = ['centre' => $centre->id, 'media' => $this->value, 'fichier' => $fichier];
        $url = $apercu
            ? URL::temporarySignedRoute('centres.media.apercu', now()->addHours(2), $params, absolute: false)
            : route('centres.media.public', $params, absolute: false);

        return match ($this) {
            self::Video => ['url' => $url, 'transcription' => $centre->video_intro_transcription],
            self::Logo => ['url' => $url, 'couleur' => $centre->logo_couleur, 'accent_actif' => $centre->logo_accent_actif],
            self::Portrait => ['url' => $url],
        };
    }

    public function fichierPublie(?array $version): ?string
    {
        $cle = match ($this) {
            self::Video => 'video_intro',
            self::Logo => 'logo',
            self::Portrait => 'portrait_direction',
        };
        $fichier = basename($version[$cle]['url'] ?? '');

        return preg_match('/^[a-zA-Z0-9]{40}\.(mp4|webm|png|jpg)$/D', $fichier) ? $fichier : null;
    }

    public function enregistrer(Centre $centre, UploadedFile $fichier): string
    {
        $extension = match ($fichier->getMimeType()) {
            'video/webm' => 'webm',
            'video/mp4' => 'mp4',
            'image/png' => 'png',
            'image/jpeg' => 'jpg',
        };
        $nom = Str::random(40).'.'.$extension;
        if ($fichier->storeAs($this->dossier($centre->id), $nom, 'local') === false) {
            throw new RuntimeException('Impossible d’enregistrer le fichier.');
        }

        return $nom;
    }

    public function supprimer(int $centre, ?string $fichier): void
    {
        if ($fichier !== null) {
            Storage::disk('local')->delete($this->dossier($centre).'/'.$fichier);
        }
    }

    public function supprimerApresCommit(int $centre, ?string $fichier): void
    {
        if ($fichier !== null) {
            DB::afterCommit(fn () => $this->supprimer($centre, $fichier));
        }
    }

    public function supprimerAnciennePublication(Centre $centre, ?array $version): void
    {
        $ancien = $this->fichierPublie($version);
        if ($ancien !== $this->fichierCourant($centre)) {
            $this->supprimerApresCommit($centre->id, $ancien);
        }
    }

    public function lire(Centre $centre, string $fichier, bool $apercu = false): BinaryFileResponse
    {
        $chemin = $this->dossier($centre->id).'/'.$fichier;
        $disque = Storage::disk('local');
        abort_unless($disque->exists($chemin), 404);

        $response = response()->file($disque->path($chemin), [
            'Content-Type' => match (pathinfo($fichier, PATHINFO_EXTENSION)) {
                'mp4' => 'video/mp4',
                'webm' => 'video/webm',
                'png' => 'image/png',
                'jpg' => 'image/jpeg',
            },
            'Cache-Control' => $apercu ? 'private, no-store' : 'public, no-cache',
            'X-Content-Type-Options' => 'nosniff',
        ]);

        return $apercu ? $response->setPrivate() : $response;
    }

    private function dossier(int $centre): string
    {
        return $this->value.'s-centres/'.$centre;
    }
}

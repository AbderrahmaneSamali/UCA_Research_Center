<?php

namespace App\Support;

use App\Models\Centre;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class Fichiers
{
    public const DISK = 'public';

    /**
     * URL publique d'un fichier. Les chemins qui commencent par « / » ou « http »
     * (images de démonstration du frontend) sont renvoyés tels quels.
     */
    public static function url(?string $path): ?string
    {
        if (empty($path)) {
            return null;
        }

        if (Str::startsWith($path, ['http://', 'https://', '/'])) {
            return $path;
        }

        return Storage::disk(self::DISK)->url($path);
    }

    public static function enregistrer(UploadedFile $file, string $dossier, ?string $ancien = null): string
    {
        $path = $file->store($dossier, self::DISK);
        if ($path === false) {
            throw new RuntimeException('Impossible d’enregistrer le fichier.');
        }
        self::supprimer($ancien);

        return $path;
    }

    public static function supprimer(?string $path): void
    {
        if (! empty($path) && ! Str::startsWith($path, ['http://', 'https://', '/'])) {
            Storage::disk(self::DISK)->delete($path);
        }
    }

    public static function cheminPublie(?string $url, string $dossier): ?string
    {
        $prefix = parse_url(Storage::disk(self::DISK)->url($dossier.'/'), PHP_URL_PATH);
        $path = parse_url($url ?? '', PHP_URL_PATH);
        if (! is_string($prefix) || ! is_string($path) || ! str_starts_with($path, $prefix)) {
            return null;
        }

        $nom = substr($path, strlen($prefix));

        return preg_match('/^[a-zA-Z0-9]+\.[a-zA-Z0-9]+$/D', $nom) === 1 ? $dossier.'/'.$nom : null;
    }

    public static function supprimerAnciennePublication(Centre $centre, ?array $ancienneVersion): void
    {
        $image = self::cheminPublie($ancienneVersion['image_url'] ?? null, 'centres/images');
        $rapport = self::cheminPublie($ancienneVersion['rapport']['fichier_url'] ?? null, 'centres/rapports');
        if ($image !== $centre->image_path) {
            self::supprimer($image);
        }
        if ($rapport !== $centre->rapport_fichier_path) {
            self::supprimer($rapport);
        }
    }

    /** Découpe un texte multiligne en liste (lignes vides ignorées). */
    public static function lignes(?string $texte): array
    {
        if ($texte === null) {
            return [];
        }

        return array_values(array_filter(
            array_map(fn ($l) => trim(preg_replace('/^[\-•·*]\s*/u', '', $l)), preg_split('/\r\n|\r|\n/', $texte)),
            fn ($l) => $l !== ''
        ));
    }
}

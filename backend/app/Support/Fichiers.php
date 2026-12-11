<?php

namespace App\Support;

use App\Models\Centre;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class Fichiers
{
    public const DISK = 'public';

    /** Photos of researchers and doctoral students. */
    public const PHOTOS = 'centres/photos';

    /** Rules for a person's photo: a JPEG or PNG portrait, large enough for a sharp circle. */
    public const REGLES_PHOTO = ['nullable', 'image', 'mimetypes:image/png,image/jpeg', 'max:2048',
        'dimensions:min_width=160,min_height=160,max_width=4096,max_height=4096'];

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

    /**
     * The photo files of the people on a published version. They stay on disk
     * while that version is online, even once replaced in the fiche.
     *
     * @return list<string>
     */
    public static function photosPubliees(?array $version): array
    {
        return collect([...($version['membres'] ?? []), ...($version['doctorants'] ?? [])])
            ->map(fn ($p) => self::cheminPublie($p['photo_url'] ?? null, self::PHOTOS))
            ->filter()->unique()->values()->all();
    }

    /** Deletes a person's former photo, unless the published page still shows it. */
    public static function retirerPhoto(Centre $centre, ?string $ancienne): void
    {
        if ($ancienne !== null && ! in_array($ancienne, self::photosPubliees($centre->version_publiee), true)) {
            self::supprimer($ancienne);
        }
    }

    /**
     * Records the photo sent with a person's form, or removes it when asked.
     * Returns the photo's path to store.
     */
    public static function photoDuFormulaire(Request $request, Centre $centre, ?string $actuelle): ?string
    {
        if ($request->hasFile('photo')) {
            $nouvelle = self::enregistrer($request->file('photo'), self::PHOTOS);
            self::retirerPhoto($centre, $actuelle);

            return $nouvelle;
        }
        if ($request->boolean('supprimer_photo')) {
            self::retirerPhoto($centre, $actuelle);

            return null;
        }

        return $actuelle;
    }

    public static function supprimerAnciennePublication(Centre $centre, ?array $ancienneVersion): void
    {
        $actuelles = [
            ...$centre->membres()->whereNotNull('photo_path')->pluck('photo_path')->all(),
            ...$centre->doctorants()->whereNotNull('photo_path')->pluck('photo_path')->all(),
        ];
        foreach (self::photosPubliees($ancienneVersion) as $photo) {
            if (! in_array($photo, $actuelles, true)) {
                self::supprimer($photo);
            }
        }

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

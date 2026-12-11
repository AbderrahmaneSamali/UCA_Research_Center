<?php

namespace App\Support;

use App\Models\Centre;
use Illuminate\Support\Str;

/**
 * Who leads a centre, for its public page: its coordinator on the
 * University's list (database/seeders/data/centres-uca.json), found by the
 * centre's address or acronym. Portal accounts play no part: an account
 * attached to a centre may belong to whoever keeps its fiche up to date.
 */
class DirectionCentre
{
    /** @var list<array<string, mixed>>|null */
    private static ?array $liste = null;

    /** @return list<array{prenom: string, nom: string, etablissement: string|null}> */
    public static function pour(Centre $centre): array
    {
        $acronyme = Str::lower(trim((string) $centre->acronyme));
        $officiel = collect(self::liste())->first(fn (array $c) => ($c['slug'] ?? null) === $centre->slug
            || ($acronyme !== '' && Str::lower(trim((string) ($c['acronyme'] ?? ''))) === $acronyme));
        $r = $officiel['responsable'] ?? null;
        if (! $r || trim($r['nom'] ?? '') === '') {
            return [];
        }

        return [[
            'prenom' => trim($r['prenom'] ?? ''),
            'nom' => trim($r['nom']),
            'etablissement' => $r['etablissement'] ?? null,
        ]];
    }

    /** @return list<array<string, mixed>> */
    private static function liste(): array
    {
        if (self::$liste === null) {
            $fichier = database_path('seeders/data/centres-uca.json');
            self::$liste = is_file($fichier) ? json_decode((string) file_get_contents($fichier), true)['centres'] ?? [] : [];
        }

        return self::$liste;
    }
}

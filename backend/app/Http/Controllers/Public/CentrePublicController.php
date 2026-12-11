<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Annonce;
use App\Models\Centre;
use App\Support\CentreSerializer;
use App\Support\DirectionCentre;
use Illuminate\Http\JsonResponse;

/**
 * Site public : on ne sert que la version validée (`version_publiee`) de chaque centre.
 */
class CentrePublicController extends Controller
{
    public function index(): JsonResponse
    {
        $centres = Centre::publies()->orderBy('ordre')->orderBy('nom')->get();

        $data = $centres->map(function (Centre $c) {
            $v = $c->version_publiee;

            return [
                'id' => $c->id,
                'slug' => $c->slug,
                'nom' => $v['nom'] ?? $c->nom,
                'acronyme' => $v['acronyme'] ?? null,
                'descripteur' => $v['descripteur'] ?? null,
                'resume' => $v['resume'] ?? null,
                'image_url' => $v['image_url'] ?? null,
                'image_alt' => $v['image_alt'] ?? null,
                'accent' => $v['accent'] ?? 'clay',
                'mots_cles' => $v['mots_cles'] ?? [],
                'axes' => collect($v['axes'] ?? [])->pluck('intitule')->values()->all(),
                'statistiques' => $v['statistiques'] ?? null,
            ];
        })->values();

        return response()->json([
            'data' => $data,
            'statistiques' => [
                'centres' => $data->count(),
                'chercheurs' => $data->sum(fn ($c) => $c['statistiques']['chercheurs'] ?? 0),
                'doctorants' => $data->sum(fn ($c) => $c['statistiques']['doctorants'] ?? 0),
                'axes' => $data->sum(fn ($c) => $c['statistiques']['axes'] ?? 0),
                'annonces' => Annonce::visibles()->count(),
            ],
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $centre = Centre::publies()->where('slug', $slug)->firstOrFail();

        $annonces = $centre->annonces()->visibles()->with('centre')
            ->orderByDesc('publie_at')->limit(6)->get()
            ->map(fn (Annonce $a) => CentreSerializer::annonce($a))->values();

        return response()->json([
            'data' => array_merge($centre->version_publiee, [
                'slug' => $centre->slug,
                'publie_at' => $centre->publie_at?->toIso8601String(),
                'annonces' => $annonces,
                // Read at each visit: a change of coordinator shows at once.
                'direction' => DirectionCentre::pour($centre),
            ]),
        ]);
    }
}

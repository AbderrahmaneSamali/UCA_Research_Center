<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Lien;
use App\Support\LiensPrincipaux;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** The admin « Liens » page: links to the portal's pages and to other sites. */
class LienAdminController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json($this->etat());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->valider($request);
        $data['position'] = (int) Lien::max('position') + 1;
        $lien = Lien::create($data);

        return response()->json(['message' => "Lien « {$lien->libelle} » ajouté."] + $this->etat(), 201);
    }

    public function update(Request $request, Lien $lien): JsonResponse
    {
        $lien->update($this->valider($request));

        return response()->json(['message' => "Lien « {$lien->libelle} » enregistré."] + $this->etat());
    }

    public function destroy(Lien $lien): JsonResponse
    {
        $lien->delete();

        return response()->json(['message' => "Lien « {$lien->libelle} » supprimé."] + $this->etat());
    }

    /** Swaps the link with its neighbour in the same section. */
    public function deplacer(Request $request, Lien $lien): JsonResponse
    {
        $sens = $request->validate(['sens' => ['required', Rule::in(['haut', 'bas'])]])['sens'];

        DB::transaction(function () use ($lien, $sens) {
            $ordre = Lien::where('rubrique', $lien->rubrique)->lockForUpdate()->orderBy('position')->orderBy('id')->get()->all();
            $i = array_search($lien->id, array_map(fn (Lien $l) => $l->id, $ordre), true);
            $j = $sens === 'haut' ? $i - 1 : $i + 1;
            if ($i === false || ! isset($ordre[$j])) {
                return;
            }

            // The section keeps the positions it already had, strictly increasing,
            // so its place among the other sections does not change.
            $positions = array_map(fn (Lien $l) => $l->position, $ordre);
            [$ordre[$i], $ordre[$j]] = [$ordre[$j], $ordre[$i]];
            foreach ($ordre as $k => $l) {
                $l->position = $k === 0 ? $positions[0] : max($positions[$k], $ordre[$k - 1]->position + 1);
                $l->save();
            }
        });

        return response()->json(['message' => 'Ordre des liens enregistré.'] + $this->etat());
    }

    /** Adds back the main links that were deleted, without touching the others. */
    public function retablir(): JsonResponse
    {
        $presents = Lien::pluck('url')->all();
        $manquants = array_values(array_filter(LiensPrincipaux::LISTE, fn (array $l) => ! in_array($l['url'], $presents, true)));

        $position = (int) Lien::max('position');
        foreach ($manquants as $lien) {
            Lien::create($lien + ['position' => ++$position]);
        }

        $n = count($manquants);
        $message = match ($n) {
            0 => 'Tous les liens principaux sont déjà présents.',
            1 => '1 lien principal rétabli.',
            default => "$n liens principaux rétablis.",
        };

        return response()->json(['message' => $message] + $this->etat());
    }

    /** @return array<string, mixed> */
    private function valider(Request $request): array
    {
        $request->merge([
            'url' => is_string($request->input('url')) ? trim($request->input('url')) : $request->input('url'),
            'rubrique' => is_string($request->input('rubrique')) ? trim($request->input('rubrique')) : $request->input('rubrique'),
        ]);

        return $request->validate([
            'rubrique' => ['required', 'string', 'max:60'],
            'libelle' => ['required', 'string', 'max:120'],
            'url' => ['required', 'string', 'max:2048', function (string $attribut, mixed $valeur, Closure $echec) {
                if (! self::adresseValide((string) $valeur)) {
                    $echec('Indiquez une page du portail commençant par « / » (par exemple /connexion) ou une adresse complète commençant par https://.');
                }
            }],
            'description' => ['nullable', 'string', 'max:255'],
        ], [], [
            'rubrique' => 'rubrique',
            'libelle' => 'libellé',
            'url' => 'adresse',
        ]);
    }

    /** A path on this portal, or an http(s) address on another site. Nothing else (javascript:, //host…). */
    public static function adresseValide(string $url): bool
    {
        if (preg_match('/\s/', $url)) {
            return false;
        }
        if (str_starts_with($url, '/')) {
            return ! str_starts_with($url, '//') && ! str_starts_with($url, '/\\');
        }

        return filter_var($url, FILTER_VALIDATE_URL) !== false
            && in_array(strtolower((string) parse_url($url, PHP_URL_SCHEME)), ['http', 'https'], true)
            && (string) parse_url($url, PHP_URL_HOST) !== '';
    }

    /** @return array<string, mixed> */
    private function etat(): array
    {
        $liens = Lien::orderBy('position')->orderBy('id')->get();
        $presents = $liens->pluck('url')->all();

        return [
            'data' => $liens->map(fn (Lien $l) => $l->serialiser())->values(),
            'rubriques' => $liens->pluck('rubrique')->unique()->values(),
            'principaux_manquants' => count(array_diff(LiensPrincipaux::urls(), $presents)),
        ];
    }
}

<?php

namespace App\Http\Controllers\Espace;

use App\Http\Controllers\Controller;
use App\Models\Annonce;
use App\Models\Centre;
use App\Support\CentreSerializer;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * 8. Annonces du centre. Publiées directement par le responsable, sans validation.
 * Envoi en multipart/form-data (photo).
 */
class AnnonceController extends Controller
{
    public function index(Centre $centre): JsonResponse
    {
        $this->authorize('manageAnnonces', $centre);

        $annonces = $centre->annonces()->with(['centre', 'auteur'])
            ->orderByRaw('publie_at is null desc')->orderByDesc('publie_at')->orderByDesc('created_at')
            ->get()->map(fn (Annonce $a) => CentreSerializer::annonce($a, true))->values();

        return response()->json(['data' => $annonces, 'types' => Annonce::TYPES]);
    }

    protected function valider(Request $request): array
    {
        return $request->validate([
            'type' => ['required', Rule::in(array_keys(Annonce::TYPES))],
            'titre' => ['required', 'string', 'max:255'],
            'resume' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string', 'max:20000'],
            'date_evenement' => ['nullable', 'date'],
            'lieu' => ['nullable', 'string', 'max:255'],
            'lien_externe' => ['nullable', 'url', 'max:255'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.config('centres.max_image_kb')],
            'photo_alt' => ['nullable', 'string', 'max:255'],
            'supprimer_photo' => ['nullable', 'boolean'],
            'statut' => ['required', Rule::in(['brouillon', 'publie'])],
        ]);
    }

    public function store(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('manageAnnonces', $centre);
        $data = $this->valider($request);

        $annonce = new Annonce(collect($data)->except(['photo', 'supprimer_photo', 'statut'])->all());
        $annonce->centre()->associate($centre);
        $annonce->user_id = $request->user()->id;
        if ($request->hasFile('photo')) {
            $annonce->photo_path = Fichiers::enregistrer($request->file('photo'), 'annonces');
        }
        $this->appliquerStatut($annonce, $data['statut']);
        $annonce->save();

        return response()->json([
            'message' => $annonce->statut === 'publie' ? 'Annonce publiée.' : 'Brouillon enregistré.',
            'data' => CentreSerializer::annonce($annonce->load(['centre', 'auteur']), true),
        ], 201);
    }

    public function update(Request $request, Annonce $annonce): JsonResponse
    {
        $this->authorize('manageAnnonces', $annonce->centre);
        $data = $this->valider($request);

        $annonce->fill(collect($data)->except(['photo', 'supprimer_photo', 'statut'])->all());
        if ($request->hasFile('photo')) {
            $annonce->photo_path = Fichiers::enregistrer($request->file('photo'), 'annonces', $annonce->photo_path);
        } elseif ($request->boolean('supprimer_photo')) {
            Fichiers::supprimer($annonce->photo_path);
            $annonce->photo_path = null;
        }
        $this->appliquerStatut($annonce, $data['statut']);
        $annonce->save();

        return response()->json([
            'message' => 'Annonce enregistrée.',
            'data' => CentreSerializer::annonce($annonce->load(['centre', 'auteur']), true),
        ]);
    }

    public function destroy(Annonce $annonce): JsonResponse
    {
        $this->authorize('manageAnnonces', $annonce->centre);
        Fichiers::supprimer($annonce->photo_path);
        $annonce->delete();

        return response()->json(['message' => 'Annonce supprimée.']);
    }

    protected function appliquerStatut(Annonce $annonce, string $statut): void
    {
        $annonce->statut = $statut;
        if ($statut === 'publie' && ! $annonce->publie_at) {
            $annonce->publie_at = now();
        }
        if ($statut === 'brouillon') {
            $annonce->publie_at = null;
        }
    }
}

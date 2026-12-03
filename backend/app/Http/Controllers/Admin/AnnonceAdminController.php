<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Annonce;
use App\Support\CentreSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Modération des annonces de tous les centres. */
class AnnonceAdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'centre_id' => ['nullable', 'integer'],
            'statut' => ['nullable', Rule::in(['brouillon', 'publie', 'masquee'])],
        ]);

        $query = Annonce::with(['centre', 'auteur'])->orderByDesc('created_at');
        if ($id = $request->input('centre_id')) {
            $query->where('centre_id', $id);
        }
        if ($statut = $request->input('statut')) {
            $statut === 'masquee' ? $query->where('masquee', true) : $query->where('statut', $statut);
        }

        return response()->json([
            'data' => $query->limit(500)->get()->map(fn (Annonce $a) => CentreSerializer::annonce($a, true))->values(),
            'types' => Annonce::TYPES,
        ]);
    }

    public function updateVisibilite(Request $request, Annonce $annonce): JsonResponse
    {
        $data = $request->validate(['masquee' => ['required', 'boolean']]);
        $annonce->forceFill(['masquee' => $data['masquee']])->save();

        return response()->json([
            'message' => $data['masquee'] ? 'Annonce masquée du site.' : 'Annonce de nouveau visible.',
            'data' => CentreSerializer::annonce($annonce->load(['centre', 'auteur']), true),
        ]);
    }
}

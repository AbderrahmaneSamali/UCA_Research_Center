<?php

namespace App\Http\Controllers\Espace;

use App\Http\Controllers\Controller;
use App\Models\Centre;
use App\Models\Doctorant;
use App\Support\CentreSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** 5. Doctorants */
class DoctorantController extends Controller
{
    protected function regles(): array
    {
        return [
            // Only the name and first name are required.
            'nom' => ['required', 'string', 'max:120'],
            'prenom' => ['required', 'string', 'max:120'],
            'sujet_these' => ['nullable', 'string', 'max:1000'],
            'date_premiere_inscription' => ['nullable', 'date', 'before_or_equal:today'],
            'directeur_these' => ['nullable', 'string', 'max:255'],
            'co_directeur_these' => ['nullable', 'string', 'max:255'],
            'etablissement_inscription' => ['nullable', 'string', 'max:255'],
            'laboratoire' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function store(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $centre->doctorants()->create($request->validate($this->regles()));

        return $this->reponse($centre, 'Doctorant ajouté.', 201);
    }

    public function update(Request $request, Doctorant $doctorant): JsonResponse
    {
        $this->authorize('updateContent', $doctorant->centre);
        $doctorant->update($request->validate($this->regles()));

        return $this->reponse($doctorant->centre, 'Doctorant enregistré.');
    }

    public function destroy(Doctorant $doctorant): JsonResponse
    {
        $centre = $doctorant->centre;
        $this->authorize('updateContent', $centre);
        $doctorant->delete();

        return $this->reponse($centre, 'Doctorant supprimé.');
    }

    protected function reponse(Centre $centre, string $message, int $status = 200): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'data' => CentreSerializer::edition($centre->fresh()),
        ], $status);
    }
}

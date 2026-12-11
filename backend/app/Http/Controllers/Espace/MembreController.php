<?php

namespace App\Http\Controllers\Espace;

use App\Http\Controllers\Controller;
use App\Models\Centre;
use App\Models\Membre;
use App\Support\CentreSerializer;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** 4. Membres (chercheurs) par axe. Envoi en multipart/form-data (CV PDF). */
class MembreController extends Controller
{
    protected function valider(Request $request, Centre $centre): array
    {
        $axes = $centre->axes()->pluck('id')->all();

        return $request->validate([
            'nom' => ['required', 'string', 'max:120'],
            'prenom' => ['required', 'string', 'max:120'],
            'grade' => ['nullable', 'string', 'max:120'],
            'etablissement' => ['required', 'string', 'max:255'],
            'laboratoire' => ['nullable', 'string', 'max:255'],
            'statut' => ['required', Rule::in(['permanent', 'associe'])],
            'email' => ['required', 'email', 'max:255'],
            'open_research_url' => ['nullable', 'url', 'max:255'],
            'axe_principal_id' => ['nullable', Rule::in($axes)],
            'axes_secondaires' => ['nullable', 'array'],
            'axes_secondaires.*' => [Rule::in($axes)],
            'cv' => ['nullable', 'file', 'mimes:pdf', 'max:'.config('centres.max_cv_kb')],
            'supprimer_cv' => ['nullable', 'boolean'],
            'photo' => Fichiers::REGLES_PHOTO,
            'supprimer_photo' => ['nullable', 'boolean'],
        ]);
    }

    public function store(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $data = $this->valider($request, $centre);

        $membre = new Membre(collect($data)->except(['cv', 'supprimer_cv', 'photo', 'supprimer_photo', 'axes_secondaires'])->all());
        $membre->centre()->associate($centre);
        if ($request->hasFile('cv')) {
            $membre->cv_path = Fichiers::enregistrer($request->file('cv'), 'centres/cv');
        }
        $membre->photo_path = Fichiers::photoDuFormulaire($request, $centre, null);
        $membre->save();
        $membre->axesSecondaires()->sync($this->secondaires($data));

        return $this->reponse($centre, 'Membre ajouté.', 201);
    }

    public function update(Request $request, Membre $membre): JsonResponse
    {
        $centre = $membre->centre;
        $this->authorize('updateContent', $centre);
        $data = $this->valider($request, $centre);

        $membre->fill(collect($data)->except(['cv', 'supprimer_cv', 'photo', 'supprimer_photo', 'axes_secondaires'])->all());
        $membre->photo_path = Fichiers::photoDuFormulaire($request, $centre, $membre->photo_path);
        if ($request->hasFile('cv')) {
            $membre->cv_path = Fichiers::enregistrer($request->file('cv'), 'centres/cv', $membre->cv_path);
        } elseif ($request->boolean('supprimer_cv')) {
            Fichiers::supprimer($membre->cv_path);
            $membre->cv_path = null;
        }
        $membre->save();
        $membre->axesSecondaires()->sync($this->secondaires($data));

        return $this->reponse($centre, 'Membre enregistré.');
    }

    public function destroy(Membre $membre): JsonResponse
    {
        $centre = $membre->centre;
        $this->authorize('updateContent', $centre);
        Fichiers::supprimer($membre->cv_path);
        Fichiers::retirerPhoto($centre, $membre->photo_path);
        $membre->delete();

        return $this->reponse($centre, 'Membre supprimé.');
    }

    protected function secondaires(array $data): array
    {
        return collect($data['axes_secondaires'] ?? [])
            ->map(fn ($id) => (int) $id)
            ->reject(fn ($id) => $id === (int) ($data['axe_principal_id'] ?? 0))
            ->unique()->values()->all();
    }

    protected function reponse(Centre $centre, string $message, int $status = 200): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'data' => CentreSerializer::edition($centre->fresh()),
        ], $status);
    }
}

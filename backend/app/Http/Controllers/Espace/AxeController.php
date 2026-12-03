<?php

namespace App\Http\Controllers\Espace;

use App\Http\Controllers\Controller;
use App\Models\Axe;
use App\Models\Centre;
use App\Support\CentreSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** 3. Axes / équipes scientifiques et leurs coordinateurs */
class AxeController extends Controller
{
    protected function regles(): array
    {
        return [
            'intitule' => ['required', 'string', 'max:255'],
            'objectifs' => ['nullable', 'string', 'max:6000'],
            'problematiques' => ['nullable', 'string', 'max:6000'],
            'coordinateurs' => ['nullable', 'array', 'max:10'],
            'coordinateurs.*.nom' => ['required', 'string', 'max:120'],
            'coordinateurs.*.prenom' => ['required', 'string', 'max:120'],
            'coordinateurs.*.grade' => ['nullable', 'string', 'max:120'],
            'coordinateurs.*.etablissement' => ['nullable', 'string', 'max:255'],
            'coordinateurs.*.expertise' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function store(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $data = $request->validate($this->regles());

        DB::transaction(function () use ($centre, $data) {
            $axe = $centre->axes()->create([
                'intitule' => $data['intitule'],
                'objectifs' => $data['objectifs'] ?? null,
                'problematiques' => $data['problematiques'] ?? null,
                'ordre' => (int) $centre->axes()->max('ordre') + 1,
            ]);
            $this->syncCoordinateurs($axe, $data['coordinateurs'] ?? []);
        });

        return $this->reponse($centre, 'Axe ajouté.', 201);
    }

    public function update(Request $request, Axe $axe): JsonResponse
    {
        $this->authorize('updateContent', $axe->centre);
        $data = $request->validate($this->regles());

        DB::transaction(function () use ($axe, $data) {
            $axe->update([
                'intitule' => $data['intitule'],
                'objectifs' => $data['objectifs'] ?? null,
                'problematiques' => $data['problematiques'] ?? null,
            ]);
            $this->syncCoordinateurs($axe, $data['coordinateurs'] ?? []);
        });

        return $this->reponse($axe->centre, 'Axe enregistré.');
    }

    public function destroy(Axe $axe): JsonResponse
    {
        $centre = $axe->centre;
        $this->authorize('updateContent', $centre);
        $axe->delete();

        return $this->reponse($centre, 'Axe supprimé.');
    }

    /** Réordonner : { "ordre": [idAxe1, idAxe2, ...] } */
    public function reorder(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $ids = $request->validate(['ordre' => ['required', 'array'], 'ordre.*' => ['integer']])['ordre'];

        foreach (array_values($ids) as $i => $id) {
            $centre->axes()->whereKey($id)->update(['ordre' => $i]);
        }

        return $this->reponse($centre, 'Ordre des axes enregistré.');
    }

    protected function syncCoordinateurs(Axe $axe, array $coordinateurs): void
    {
        $axe->coordinateurs()->delete();
        foreach (array_values($coordinateurs) as $i => $c) {
            $axe->coordinateurs()->create([
                'nom' => $c['nom'],
                'prenom' => $c['prenom'],
                'grade' => $c['grade'] ?? null,
                'etablissement' => $c['etablissement'] ?? null,
                'expertise' => $c['expertise'] ?? null,
                'ordre' => $i,
            ]);
        }
    }

    protected function reponse(Centre $centre, string $message, int $status = 200): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'data' => CentreSerializer::edition($centre->fresh()),
        ], $status);
    }
}

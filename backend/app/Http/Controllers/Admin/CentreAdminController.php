<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Centre;
use App\Models\User;
use App\Notifications\StatutCentreNotification;
use App\Support\CentreSerializer;
use App\Support\Fichiers;
use App\Support\MediaCentre;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CentreAdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'statut' => ['nullable', Rule::in(Centre::STATUTS)],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $query = Centre::with('responsables')
            ->withCount(['annonces', 'axes', 'membres', 'doctorants'])
            ->orderBy('ordre')->orderBy('nom');

        if ($statut = $request->input('statut')) {
            $query->where('statut', $statut);
        }
        if ($q = $request->input('q')) {
            $query->where(fn ($w) => $w->where('nom', 'like', "%{$q}%")->orWhere('acronyme', 'like', "%{$q}%"));
        }

        $data = $query->get()->map(fn (Centre $c) => CentreSerializer::resume($c) + [
            'statut' => $c->statut,
            'soumis_at' => $c->soumis_at?->toIso8601String(),
            'publie_at' => $c->publie_at?->toIso8601String(),
            'est_publie' => $c->version_publiee !== null,
            'est_visible' => $c->est_visible,
            'ordre' => $c->ordre,
            'responsables' => $c->responsables->map(fn ($u) => $u->only(['id', 'name', 'email']))->values(),
            'compteurs' => [
                'annonces' => $c->annonces_count,
                'axes' => $c->axes_count,
                'membres' => $c->membres_count,
                'doctorants' => $c->doctorants_count,
            ],
        ]);

        return response()->json(['data' => $data]);
    }

    protected function regles(?Centre $centre = null): array
    {
        return [
            'nom' => [$centre ? 'sometimes' : 'required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:120', 'alpha_dash', Rule::unique('centres', 'slug')->ignore($centre?->id)],
            'acronyme' => ['nullable', 'string', 'max:40'],
            'descripteur' => ['nullable', 'string', 'max:255'],
            'resume' => ['nullable', 'string', 'max:600'],
            'image_alt' => ['nullable', 'string', 'max:255'],
            'accent' => ['nullable', Rule::in(['clay', 'sand'])],
            'mots_cles' => ['nullable', 'array', 'max:15'],
            'mots_cles.*' => ['string', 'max:60'],
            'est_visible' => ['sometimes', 'boolean'],
            'ordre' => ['sometimes', 'integer', 'min:0'],
            'responsable_ids' => ['nullable', 'array'],
            // Managers may be responsables or administrators.
            'responsable_ids.*' => ['integer', Rule::exists('users', 'id')],
        ];
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->regles());

        $attaches = [];
        $centre = DB::transaction(function () use ($data, &$attaches) {
            $centre = new Centre(collect($data)->except(['responsable_ids', 'slug'])->all());
            $centre->slug = $this->slugUnique($data['slug'] ?? $data['acronyme'] ?? $data['nom']);
            $centre->save();
            $attaches = $centre->responsables()->sync($data['responsable_ids'] ?? [])['attached'];

            return $centre;
        });

        return response()->json([
            'message' => 'Centre créé.'.$this->notifierAffectations($centre, $attaches),
            'data' => CentreSerializer::edition($centre->fresh()),
        ], 201);
    }

    public function show(Centre $centre): JsonResponse
    {
        return response()->json([
            'data' => CentreSerializer::edition($centre) + [
                'version_publiee' => $centre->version_publiee,
            ],
        ]);
    }

    public function update(Request $request, Centre $centre): JsonResponse
    {
        $data = $request->validate($this->regles($centre));

        $attaches = [];
        DB::transaction(function () use ($centre, $data, &$attaches) {
            $centre->fill(collect($data)->except(['responsable_ids', 'slug'])->all());
            if (! empty($data['slug']) && $data['slug'] !== $centre->slug) {
                $centre->slug = $this->slugUnique($data['slug'], $centre->id);
            }
            $centre->save();
            if (array_key_exists('responsable_ids', $data)) {
                $attaches = $centre->responsables()->sync($data['responsable_ids'] ?? [])['attached'];
            }
        });

        return response()->json([
            'message' => 'Centre mis à jour.'.$this->notifierAffectations($centre, $attaches),
            'data' => CentreSerializer::edition($centre->fresh()),
        ]);
    }

    public function destroy(Centre $centre): JsonResponse
    {
        foreach (MediaCentre::cases() as $media) {
            $media->supprimerApresCommit($centre->id, $media->fichierCourant($centre));
            $media->supprimerAnciennePublication($centre, $centre->version_publiee);
        }
        Fichiers::supprimerAnciennePublication($centre, $centre->version_publiee);
        Fichiers::supprimer($centre->image_path);
        Fichiers::supprimer($centre->rapport_fichier_path);
        foreach ($centre->membres as $m) {
            Fichiers::supprimer($m->cv_path);
        }
        foreach ($centre->annonces as $a) {
            Fichiers::supprimer($a->photo_path);
        }
        $centre->delete();

        return response()->json(['message' => 'Centre supprimé.']);
    }

    /**
     * Décision de l'admin : « valide » publie la fiche telle quelle,
     * « en_revision » renvoie la fiche au responsable avec un commentaire.
     */
    public function updateStatut(Request $request, Centre $centre): JsonResponse
    {
        $data = $request->validate([
            'statut' => ['required', Rule::in(Centre::STATUTS)],
            'commentaire' => ['nullable', 'string', 'max:4000', Rule::requiredIf($request->input('statut') === Centre::STATUT_EN_REVISION)],
            'notifier' => ['nullable', 'boolean'],
        ]);

        $ancienneVersion = $centre->version_publiee;
        $centre->statut = $data['statut'];

        if ($data['statut'] === Centre::STATUT_VALIDE) {
            $centre->valide_at = now();
            $centre->publie_at = now();
            $centre->version_publiee = CentreSerializer::publique($centre->fresh());
        }
        $centre->save();
        if ($data['statut'] === Centre::STATUT_VALIDE) {
            Fichiers::supprimerAnciennePublication($centre, $ancienneVersion);
            foreach (MediaCentre::cases() as $media) {
                $media->supprimerAnciennePublication($centre, $ancienneVersion);
            }
        }

        $centre->commentaires()->create([
            'user_id' => $request->user()->id,
            'statut' => $data['statut'],
            'commentaire' => $data['commentaire'] ?? null,
        ]);

        $echecEnvoi = '';
        if (in_array($data['statut'], [Centre::STATUT_VALIDE, Centre::STATUT_EN_REVISION], true)
            && $request->boolean('notifier', true)) {
            $echecEnvoi = $this->notifierStatut($centre, $data['commentaire'] ?? null);
        }

        $messages = [
            Centre::STATUT_VALIDE => 'Fiche validée et publiée sur le site.',
            Centre::STATUT_EN_REVISION => 'Fiche renvoyée au responsable pour modification.',
            Centre::STATUT_SOUMIS => 'Statut mis à jour.',
            Centre::STATUT_BROUILLON => 'Fiche remise en brouillon.',
        ];

        return response()->json([
            'message' => $messages[$data['statut']].$echecEnvoi,
            'data' => CentreSerializer::edition($centre->fresh()),
        ]);
    }

    /** Retire le centre du site public (la fiche est conservée). */
    public function depublier(Centre $centre): JsonResponse
    {
        $ancienneVersion = $centre->version_publiee;
        $centre->forceFill(['version_publiee' => null, 'publie_at' => null])->save();
        Fichiers::supprimerAnciennePublication($centre, $ancienneVersion);
        foreach (MediaCentre::cases() as $media) {
            $media->supprimerAnciennePublication($centre, $ancienneVersion);
        }

        return response()->json([
            'message' => 'Le centre n’apparaît plus sur le site.',
            'data' => CentreSerializer::edition($centre->fresh()),
        ]);
    }

    /**
     * Tells the centre's responsables about the decision. A failed email must
     * not undo the decision: by then the publication is saved and the files
     * of the previous version are deleted. Each responsable is tried on their
     * own; returns a sentence for the admin's message when some did not go.
     */
    protected function notifierStatut(Centre $centre, ?string $commentaire): string
    {
        $echecs = $centre->responsables()->where('is_active', true)->get()
            ->reject(function (User $responsable) use ($centre, $commentaire) {
                try {
                    $responsable->notify(new StatutCentreNotification($centre, $commentaire));

                    return true;
                } catch (\Throwable $e) {
                    report($e);

                    return false;
                }
            })
            ->pluck('email');

        return $echecs->isEmpty()
            ? ''
            : ' L’e-mail de notification n’a pas pu être envoyé à '.$echecs->implode(', ').'.';
    }

    /**
     * Prévient par e-mail les responsables qui viennent de recevoir ce centre.
     * Renvoie une phrase à ajouter au message de l'admin si un envoi a échoué.
     *
     * @param  array<int|string>  $userIds
     */
    protected function notifierAffectations(Centre $centre, array $userIds): string
    {
        $echecs = User::whereIn('id', $userIds)->get()
            ->reject(fn (User $user) => $user->notifierAffectation([$centre->id]))
            ->pluck('email');

        return $echecs->isEmpty()
            ? ''
            : ' L’e-mail d’affectation n’a pas pu être envoyé à '.$echecs->implode(', ').'.';
    }

    protected function slugUnique(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'centre';
        $slug = $base;
        $i = 2;
        while (Centre::where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}

<?php

namespace App\Http\Controllers\Espace;

use App\Http\Controllers\Controller;
use App\Models\Annonce;
use App\Models\Centre;
use App\Models\User;
use App\Notifications\AnnonceSoumiseNotification;
use App\Support\CentreSerializer;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;

/**
 * 8. Annonces du centre. Le responsable les rédige puis les envoie à
 * l'administration : elles ne paraissent sur le site qu'une fois validées.
 * Une annonce modifiée repart en validation. Un administrateur qui gère un
 * centre publie directement. Envoi en multipart/form-data (photo).
 */
class AnnonceController extends Controller
{
    public function index(Centre $centre): JsonResponse
    {
        $this->authorize('manageAnnonces', $centre);

        $annonces = $centre->annonces()->with(['centre', 'auteur'])
            ->orderByRaw("statut = 'refusee' desc")->orderByRaw("statut = 'en_attente' desc")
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
            // « publie » and « en_attente » both ask for publication; only an admin's goes straight online.
            'statut' => ['required', Rule::in([Annonce::STATUT_BROUILLON, Annonce::STATUT_EN_ATTENTE, Annonce::STATUT_PUBLIE])],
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
        $this->appliquerStatut($annonce, $data['statut'], $request->user());
        $annonce->save();
        $this->prevenirAdministration($annonce, null);

        return response()->json([
            'message' => $this->message($annonce, null),
            'data' => CentreSerializer::annonce($annonce->load(['centre', 'auteur']), true),
        ], 201);
    }

    public function update(Request $request, Annonce $annonce): JsonResponse
    {
        $this->authorize('manageAnnonces', $annonce->centre);
        $data = $this->valider($request);

        $avant = $annonce->statut;
        $annonce->fill(collect($data)->except(['photo', 'supprimer_photo', 'statut'])->all());
        if ($request->hasFile('photo')) {
            $annonce->photo_path = Fichiers::enregistrer($request->file('photo'), 'annonces', $annonce->photo_path);
        } elseif ($request->boolean('supprimer_photo')) {
            Fichiers::supprimer($annonce->photo_path);
            $annonce->photo_path = null;
        }
        $this->appliquerStatut($annonce, $data['statut'], $request->user());
        $annonce->save();
        $this->prevenirAdministration($annonce, $avant);

        return response()->json([
            'message' => $this->message($annonce, $avant),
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

    /**
     * A draft stays a draft. Any other save asks for publication: an
     * administrator publishes at once; a responsable's annonce waits for
     * validation and is off the site until then, edits included.
     */
    protected function appliquerStatut(Annonce $annonce, string $demande, User $auteur): void
    {
        $annonce->motif_refus = null;

        if ($demande === Annonce::STATUT_BROUILLON) {
            $annonce->forceFill([
                'statut' => Annonce::STATUT_BROUILLON, 'publie_at' => null,
                'soumise_at' => null, 'validee_at' => null, 'validee_par' => null,
            ]);

            return;
        }

        if ($auteur->isAdmin()) {
            $annonce->forceFill([
                'statut' => Annonce::STATUT_PUBLIE,
                'publie_at' => $annonce->publie_at ?? now(),
                'soumise_at' => $annonce->soumise_at ?? now(),
                'validee_at' => now(),
                'validee_par' => $auteur->id,
            ]);

            return;
        }

        $annonce->forceFill([
            'statut' => Annonce::STATUT_EN_ATTENTE, 'publie_at' => null,
            'soumise_at' => now(), 'validee_at' => null, 'validee_par' => null,
        ]);
    }

    /** E-mails the administrators when an annonce starts waiting for them. */
    protected function prevenirAdministration(Annonce $annonce, ?string $avant): void
    {
        if ($annonce->statut !== Annonce::STATUT_EN_ATTENTE || $avant === Annonce::STATUT_EN_ATTENTE) {
            return;
        }

        $admins = User::where('role', User::ROLE_ADMIN)->where('is_active', true)->get();
        try {
            Notification::send($admins, new AnnonceSoumiseNotification($annonce->loadMissing('centre')));
        } catch (\Throwable $e) {
            // The annonce is saved and listed for the admins; the email is a courtesy.
            report($e);
        }
    }

    protected function message(Annonce $annonce, ?string $avant): string
    {
        return match ($annonce->statut) {
            Annonce::STATUT_PUBLIE => 'Annonce publiée.',
            Annonce::STATUT_EN_ATTENTE => $avant === Annonce::STATUT_PUBLIE
                ? 'Modifications envoyées à l’administration. L’annonce est retirée du site jusqu’à leur validation.'
                : 'Annonce envoyée à l’administration. Elle paraîtra sur le site dès sa validation.',
            default => $avant === Annonce::STATUT_PUBLIE ? 'Annonce retirée du site.' : 'Brouillon enregistré.',
        };
    }
}

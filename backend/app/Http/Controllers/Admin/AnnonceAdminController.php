<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Annonce;
use App\Notifications\AnnonceDecisionNotification;
use App\Support\CentreSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Validation et modération des annonces de tous les centres. Une annonce
 * envoyée par un responsable ne paraît sur le site qu'après validation.
 */
class AnnonceAdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'centre_id' => ['nullable', 'integer'],
            'statut' => ['nullable', Rule::in([...Annonce::STATUTS, 'masquee'])],
        ]);

        // Annonces waiting for a decision come first.
        $query = Annonce::with(['centre', 'auteur'])
            ->orderByRaw("statut = 'en_attente' desc")
            ->orderByDesc('soumise_at')
            ->orderByDesc('created_at');
        if ($id = $request->input('centre_id')) {
            $query->where('centre_id', $id);
        }
        if ($statut = $request->input('statut')) {
            $statut === 'masquee' ? $query->where('masquee', true) : $query->where('statut', $statut);
        }

        return response()->json([
            'data' => $query->limit(500)->get()->map(fn (Annonce $a) => CentreSerializer::annonce($a, true))->values(),
            'types' => Annonce::TYPES,
            'en_attente' => Annonce::where('statut', Annonce::STATUT_EN_ATTENTE)->count(),
        ]);
    }

    /** « valider » publie l'annonce sur le site ; « refuser » la renvoie au responsable avec un motif. */
    public function decision(Request $request, Annonce $annonce): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in(['valider', 'refuser'])],
            'motif' => ['nullable', 'string', 'max:2000', Rule::requiredIf($request->input('decision') === 'refuser')],
        ], [
            'motif.required' => 'Indiquez au responsable pourquoi l’annonce n’est pas publiée.',
        ]);

        if (! in_array($annonce->statut, [Annonce::STATUT_EN_ATTENTE, Annonce::STATUT_PUBLIE, Annonce::STATUT_REFUSEE], true)) {
            return response()->json(['message' => 'Ce brouillon n’a pas été envoyé pour validation.'], 422);
        }

        if ($data['decision'] === 'valider') {
            $annonce->forceFill([
                'statut' => Annonce::STATUT_PUBLIE,
                'publie_at' => $annonce->publie_at ?? now(),
                'validee_at' => now(),
                'validee_par' => $request->user()->id,
                'motif_refus' => null,
            ])->save();
            $message = 'Annonce validée et publiée sur le site.';
        } else {
            $annonce->forceFill([
                'statut' => Annonce::STATUT_REFUSEE,
                'publie_at' => null,
                'validee_at' => null,
                'validee_par' => null,
                'motif_refus' => $data['motif'],
            ])->save();
            $message = 'Annonce refusée. Le responsable peut la modifier et l’envoyer de nouveau.';
        }

        return response()->json([
            'message' => $message.$this->prevenirAuteur($annonce),
            'data' => CentreSerializer::annonce($annonce->load(['centre', 'auteur']), true),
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

    /**
     * Tells the author about the decision. A failed email does not undo the
     * decision; it returns a sentence for the admin's message instead.
     */
    protected function prevenirAuteur(Annonce $annonce): string
    {
        $auteur = $annonce->auteur;
        if (! $auteur || ! $auteur->is_active || $auteur->is(request()->user())) {
            return '';
        }

        try {
            $auteur->notify(new AnnonceDecisionNotification($annonce));

            return '';
        } catch (\Throwable $e) {
            report($e);

            return ' L’e-mail de notification n’a pas pu être envoyé à '.$auteur->email.'.';
        }
    }
}

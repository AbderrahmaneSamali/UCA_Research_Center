<?php

namespace App\Http\Controllers\Espace;

use App\Http\Controllers\Controller;
use App\Models\Centre;
use App\Models\Annonce;
use App\Models\User;
use App\Notifications\CentreSoumisNotification;
use App\Support\CentreSerializer;
use App\Support\DirectionCentre;
use App\Support\CouleurLogo;
use App\Support\DossierRevision;
use App\Support\Fichiers;
use App\Support\MediaCentre;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;

/**
 * Espace de gestion d'une fiche centre (responsable du centre ou admin).
 */
class CentreEspaceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        // ?miens=1: only the centres the person manages, administrators included.
        $query = $user->isAdmin() && ! $request->boolean('miens') ? Centre::query() : $user->centres();

        $centres = $query->withCount(['annonces', 'axes', 'membres', 'doctorants'])
            ->orderBy('nom')->get()
            ->map(fn (Centre $c) => CentreSerializer::resume($c) + [
                'statut' => $c->statut,
                'est_publie' => $c->version_publiee !== null,
                'modifiable' => $c->estModifiableParResponsable(),
                'compteurs' => [
                    'annonces' => $c->annonces_count,
                    'axes' => $c->axes_count,
                    'membres' => $c->membres_count,
                    'doctorants' => $c->doctorants_count,
                ],
            ]);

        return response()->json(['data' => $centres]);
    }

    public function show(Centre $centre): JsonResponse
    {
        $this->authorize('view', $centre);

        return $this->fiche($centre);
    }

    public function apercu(Centre $centre): JsonResponse
    {
        $this->authorize('view', $centre);

        $projection = CentreSerializer::publique($centre);
        $annonces = $centre->annonces()->visibles()->with('centre')
            ->orderByDesc('publie_at')->limit(6)->get()
            ->map(fn (Annonce $annonce) => CentreSerializer::annonce($annonce))->values();

        return response()->json([
            'data' => array_replace($projection, [
                'publie_at' => null,
                'annonces' => $annonces,
                'direction' => DirectionCentre::pour($centre),
                'video_intro' => MediaCentre::Video->projection($centre, apercu: true),
                'logo' => MediaCentre::Logo->projection($centre, apercu: true),
                'portrait_direction' => MediaCentre::Portrait->projection($centre, apercu: true),
            ]),
            'revision' => DossierRevision::soumission($centre, $projection),
            'completude' => CentreSerializer::completude($centre),
            'visible' => $centre->est_visible,
            'modifiable' => $centre->estModifiableParResponsable(),
        ])->header('Cache-Control', 'private, no-store');
    }

    /** En-tête : mots-clés, image (texte alternatif), descripteur et résumé. */
    public function updateIdentite(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);

        $data = $request->validate([
            'nom' => ['sometimes', 'required', 'string', 'max:255'],
            'descripteur' => ['nullable', 'string', 'max:255'],
            'resume' => ['nullable', 'string', 'max:600'],
            'image_alt' => ['nullable', 'string', 'max:255'],
            'mots_cles' => ['nullable', 'array', 'max:15'],
            'mots_cles.*' => ['string', 'max:60'],
        ]);

        if (array_key_exists('mots_cles', $data)) {
            $data['mots_cles'] = array_values(array_unique(array_filter(array_map('trim', $data['mots_cles'] ?? []))));
        }

        $centre->update($data);

        return $this->fiche($centre, 'Informations générales enregistrées.');
    }

    public function updateImage(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);

        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.config('centres.max_image_kb')],
            'image_alt' => ['nullable', 'string', 'max:255'],
        ]);

        $ancien = $centre->image_path;
        $centre->image_path = Fichiers::enregistrer($request->file('image'), 'centres/images');
        if ($request->filled('image_alt')) {
            $centre->image_alt = $request->input('image_alt');
        }
        $centre->save();

        if ($ancien !== Fichiers::cheminPublie($centre->version_publiee['image_url'] ?? null, 'centres/images')) {
            Fichiers::supprimer($ancien);
        }

        return $this->fiche($centre, 'Image enregistrée.');
    }

    public function updateVideoIntro(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $data = $request->validate([
            'video' => [$centre->video_intro_fichier ? 'nullable' : 'required', 'file', 'mimetypes:video/mp4,video/webm', 'max:51200'],
            'transcription' => ['present', 'nullable', 'string', 'max:8000'],
        ]);

        $ancien = $centre->video_intro_fichier;
        $nouveau = $request->hasFile('video') ? MediaCentre::Video->enregistrer($centre, $request->file('video')) : null;
        try {
            $centre->update([
                'video_intro_fichier' => $nouveau ?? $ancien,
                'video_intro_transcription' => $data['transcription'],
            ]);
            if ($nouveau && $ancien !== MediaCentre::Video->fichierPublie($centre->version_publiee)) {
                MediaCentre::Video->supprimerApresCommit($centre->id, $ancien);
            }

            return $this->fiche($centre, 'Vidéo de présentation enregistrée.');
        } catch (\Throwable $exception) {
            MediaCentre::Video->supprimer($centre->id, $nouveau);
            throw $exception;
        }
    }

    public function removeVideoIntro(Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $ancien = $centre->video_intro_fichier;
        $centre->update(['video_intro_fichier' => null, 'video_intro_transcription' => null]);
        if ($ancien !== MediaCentre::Video->fichierPublie($centre->version_publiee)) {
            MediaCentre::Video->supprimerApresCommit($centre->id, $ancien);
        }

        return $this->fiche($centre, 'Vidéo retirée de la fiche.');
    }

    public function updateLogo(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $data = $request->validate([
            'logo' => [$centre->logo_fichier ? 'nullable' : 'required', 'image',
                'mimetypes:image/png,image/jpeg', 'max:2048', 'dimensions:max_width=2048,max_height=2048'],
            'accent_actif' => ['required', 'boolean'],
        ]);

        $ancien = $centre->logo_fichier;
        $fichier = $request->file('logo');
        $couleur = $fichier ? CouleurLogo::extraire($fichier) : $centre->logo_couleur;
        $nouveau = $fichier ? MediaCentre::Logo->enregistrer($centre, $fichier) : null;
        try {
            $centre->update([
                'logo_fichier' => $nouveau ?? $ancien,
                'logo_couleur' => $couleur,
                'logo_accent_actif' => $data['accent_actif'],
            ]);
            if ($nouveau && $ancien !== MediaCentre::Logo->fichierPublie($centre->version_publiee)) {
                MediaCentre::Logo->supprimerApresCommit($centre->id, $ancien);
            }

            return $this->fiche($centre, 'Logo du centre enregistré.');
        } catch (\Throwable $exception) {
            MediaCentre::Logo->supprimer($centre->id, $nouveau);
            throw $exception;
        }
    }

    public function removeLogo(Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $ancien = $centre->logo_fichier;
        $centre->update(['logo_fichier' => null, 'logo_couleur' => null, 'logo_accent_actif' => true]);
        if ($ancien !== MediaCentre::Logo->fichierPublie($centre->version_publiee)) {
            MediaCentre::Logo->supprimerApresCommit($centre->id, $ancien);
        }

        return $this->fiche($centre, 'Logo retiré de la fiche.');
    }

    /** Photo of the centre's director, for the « Direction du centre » card. */
    public function updatePortrait(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $request->validate([
            'portrait' => ['required', 'image', 'mimetypes:image/png,image/jpeg', 'max:2048',
                'dimensions:min_width=160,min_height=160,max_width=4096,max_height=4096'],
        ]);

        $ancien = $centre->portrait_fichier;
        $nouveau = MediaCentre::Portrait->enregistrer($centre, $request->file('portrait'));
        try {
            $centre->update(['portrait_fichier' => $nouveau]);
            if ($ancien !== MediaCentre::Portrait->fichierPublie($centre->version_publiee)) {
                MediaCentre::Portrait->supprimerApresCommit($centre->id, $ancien);
            }

            return $this->fiche($centre, 'Photo de la direction enregistrée.');
        } catch (\Throwable $exception) {
            MediaCentre::Portrait->supprimer($centre->id, $nouveau);
            throw $exception;
        }
    }

    public function removePortrait(Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);
        $ancien = $centre->portrait_fichier;
        $centre->update(['portrait_fichier' => null]);
        if ($ancien !== MediaCentre::Portrait->fichierPublie($centre->version_publiee)) {
            MediaCentre::Portrait->supprimerApresCommit($centre->id, $ancien);
        }

        return $this->fiche($centre, 'Photo de la direction retirée de la fiche.');
    }

    /** 1. Présentation du centre */
    public function updatePresentation(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);

        $data = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
            'presentation_breve' => ['nullable', 'string', 'max:8000'],
            'domaine_scientifique' => ['nullable', 'string', 'max:8000'],
            'ambition_scientifique' => ['nullable', 'string', 'max:8000'],
            'valeur_ajoutee' => ['nullable', 'string', 'max:8000'],
            'contribution_universite_territoire' => ['nullable', 'string', 'max:8000'],
        ]);

        $centre->update($data);

        return $this->fiche($centre, 'Présentation enregistrée.');
    }

    /** 2. Projet fédérateur */
    public function updateProjetFederateur(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);

        $data = $request->validate(['projet_federateur' => ['nullable', 'string', 'max:4000']]);
        $centre->update($data);

        return $this->fiche($centre, 'Projet fédérateur enregistré.');
    }

    /** 6. Compétences et expertises */
    public function updateCompetences(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);

        $data = $request->validate([
            'domaines_expertise' => ['nullable', 'string', 'max:6000'],
            'competences_scientifiques' => ['nullable', 'string', 'max:6000'],
            'savoir_faire' => ['nullable', 'string', 'max:6000'],
            'services_prestations' => ['nullable', 'string', 'max:6000'],
        ]);
        $centre->update($data);

        return $this->fiche($centre, 'Compétences enregistrées.');
    }

    /** 7. Partenariats : la liste envoyée remplace la liste existante. */
    public function updatePartenariats(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);

        $data = $request->validate([
            'partenariats' => ['present', 'array', 'max:150'],
            'partenariats.*.type' => ['required', Rule::in(['academiques', 'socio_economiques', 'reseaux_consortiums'])],
            'partenariats.*.contenu' => ['required', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($centre, $data) {
            $centre->partenariats()->delete();
            foreach (array_values($data['partenariats']) as $i => $p) {
                $centre->partenariats()->create([
                    'type' => $p['type'],
                    'contenu' => trim($p['contenu']),
                    'ordre' => $i,
                ]);
            }
        });

        return $this->fiche($centre->fresh(), 'Partenariats enregistrés.');
    }

    /** 9. Rapport d'activité (PDF facultatif) */
    public function updateRapport(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('updateContent', $centre);

        $data = $request->validate([
            'rapport_titre' => ['nullable', 'string', 'max:255'],
            'rapport_description' => ['nullable', 'string', 'max:4000'],
            'fichier' => ['nullable', 'file', 'mimes:pdf', 'max:'.config('centres.max_rapport_kb')],
            'supprimer_fichier' => ['nullable', 'boolean'],
        ]);

        $centre->rapport_titre = $data['rapport_titre'] ?? null;
        $centre->rapport_description = $data['rapport_description'] ?? null;

        $ancien = $centre->rapport_fichier_path;
        if ($request->hasFile('fichier')) {
            $centre->rapport_fichier_path = Fichiers::enregistrer($request->file('fichier'), 'centres/rapports');
        } elseif ($request->boolean('supprimer_fichier')) {
            $centre->rapport_fichier_path = null;
        }
        $centre->save();
        if ($ancien !== $centre->rapport_fichier_path
            && $ancien !== Fichiers::cheminPublie($centre->version_publiee['rapport']['fichier_url'] ?? null, 'centres/rapports')) {
            Fichiers::supprimer($ancien);
        }

        return $this->fiche($centre, 'Rapport enregistré.');
    }

    /** Envoi de la fiche à l'admin pour validation. */
    public function soumettre(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('workflow', $centre);

        if (! $centre->estModifiableParResponsable()) {
            return response()->json(['message' => 'Cette fiche a déjà été soumise.'], 422);
        }

        $completude = CentreSerializer::completude($centre->load(CentreSerializer::RELATIONS));
        if (! $completude['peut_soumettre']) {
            return response()->json([
                'message' => 'Certaines sections obligatoires ne sont pas remplies.',
                'sections_manquantes' => $completude['obligatoires_manquantes'],
            ], 422);
        }

        $centre->forceFill(['statut' => Centre::STATUT_SOUMIS, 'soumis_at' => now()])->save();
        $centre->commentaires()->create([
            'user_id' => $request->user()->id,
            'statut' => Centre::STATUT_SOUMIS,
            'commentaire' => $request->input('commentaire'),
        ]);

        $admins = User::where('role', User::ROLE_ADMIN)->where('is_active', true)->get();
        DB::afterCommit(function () use ($admins, $centre) {
            try {
                Notification::send($admins, new CentreSoumisNotification($centre));
            } catch (\Throwable $exception) {
                report($exception);
            }
        });

        return $this->fiche($centre->fresh(), 'Fiche envoyée à l’administration pour validation.');
    }

    /** Remet la fiche en brouillon pour la modifier (la version publiée reste en ligne). */
    public function reouvrir(Request $request, Centre $centre): JsonResponse
    {
        $this->authorize('workflow', $centre);

        if ($centre->estModifiableParResponsable()) {
            return $this->fiche($centre, 'La fiche est déjà modifiable.');
        }

        $centre->forceFill(['statut' => Centre::STATUT_BROUILLON])->save();
        $centre->commentaires()->create([
            'user_id' => $request->user()->id,
            'statut' => Centre::STATUT_BROUILLON,
            'commentaire' => 'Fiche rouverte pour modification.',
        ]);

        return $this->fiche($centre->fresh(), 'La fiche est de nouveau modifiable. La version publiée reste en ligne jusqu’à la prochaine validation.');
    }

    protected function fiche(Centre $centre, ?string $message = null): JsonResponse
    {
        $centre->unsetRelations();

        return response()->json(array_filter([
            'message' => $message,
            'data' => CentreSerializer::edition($centre),
        ], fn ($v) => $v !== null));
    }
}

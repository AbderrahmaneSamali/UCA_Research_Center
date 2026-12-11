<?php

namespace App\Support;

use App\Models\Annonce;
use App\Models\Axe;
use App\Models\Centre;
use App\Models\Membre;

/**
 * Transforme un centre en tableau JSON.
 *
 *  - publique() : données affichées sur le site (pas d'emails, pas de CV).
 *    C'est ce tableau qui est figé dans `version_publiee` lors de la validation.
 *  - edition()  : toutes les données, avec les identifiants, pour l'espace responsable / admin.
 */
class CentreSerializer
{
    public const RELATIONS = [
        'axes.coordinateurs',
        'axes.membresSecondaires',
        'membres.axePrincipal',
        'membres.axesSecondaires',
        'doctorants',
        'partenariats',
    ];

    public static function resume(Centre $centre): array
    {
        return [
            'id' => $centre->id,
            'slug' => $centre->slug,
            'nom' => $centre->nom,
            'acronyme' => $centre->acronyme,
            'descripteur' => $centre->descripteur,
            'resume' => $centre->resume,
            'image_url' => Fichiers::url($centre->image_path),
            'image_alt' => $centre->image_alt,
            'accent' => $centre->accent,
            'mots_cles' => $centre->mots_cles ?? [],
        ];
    }

    public static function publique(Centre $centre): array
    {
        $centre->loadMissing(self::RELATIONS);

        $axes = $centre->axes->map(fn (Axe $axe) => [
            'id' => $axe->id,
            'intitule' => $axe->intitule,
            'objectifs' => Fichiers::lignes($axe->objectifs),
            'problematiques' => Fichiers::lignes($axe->problematiques),
            'coordinateurs' => $axe->coordinateurs->map(fn ($c) => [
                'nom' => $c->nom,
                'prenom' => $c->prenom,
                'grade' => $c->grade,
                'etablissement' => $c->etablissement,
                'expertise' => $c->expertise,
            ])->values()->all(),
            'membres' => $centre->membres
                ->filter(fn (Membre $m) => $m->axe_principal_id === $axe->id
                    || $m->axesSecondaires->contains('id', $axe->id))
                ->map(fn (Membre $m) => $m->prenom.' '.$m->nom)
                ->values()->all(),
        ])->values()->all();

        $gouvernance = [];
        foreach ($centre->axes as $axe) {
            foreach ($axe->coordinateurs as $c) {
                $gouvernance[] = [
                    'nom' => $c->nom,
                    'prenom' => $c->prenom,
                    'grade' => $c->grade,
                    'etablissement' => $c->etablissement,
                    'expertise' => $c->expertise,
                    'axe' => $axe->intitule,
                ];
            }
        }

        $partenariats = ['academiques' => [], 'socio_economiques' => [], 'reseaux_consortiums' => []];
        foreach ($centre->partenariats as $p) {
            $partenariats[$p->type][] = $p->contenu;
        }

        return self::resume($centre) + [
            'video_intro' => MediaCentre::Video->projection($centre),
            'logo' => MediaCentre::Logo->projection($centre),
            'portrait_direction' => MediaCentre::Portrait->projection($centre),
            'presentation' => [
                'presentation_breve' => $centre->presentation_breve,
                'domaine_scientifique' => $centre->domaine_scientifique,
                'ambition_scientifique' => $centre->ambition_scientifique,
                'valeur_ajoutee' => $centre->valeur_ajoutee,
                'contribution_universite_territoire' => $centre->contribution_universite_territoire,
            ],
            'projet_federateur' => $centre->projet_federateur,
            'gouvernance' => $gouvernance,
            'axes' => $axes,
            'membres' => $centre->membres->map(fn (Membre $m) => [
                'nom' => $m->nom,
                'prenom' => $m->prenom,
                'grade' => $m->grade,
                'etablissement' => $m->etablissement,
                'laboratoire' => $m->laboratoire,
                'statut' => $m->statut,
                'open_research_url' => $m->open_research_url,
                'axe_principal' => $m->axePrincipal?->intitule,
                'photo_url' => Fichiers::url($m->photo_path),
            ])->values()->all(),
            'doctorants' => $centre->doctorants->map(fn ($d) => [
                'nom' => $d->nom,
                'prenom' => $d->prenom,
                'sujet_these' => $d->sujet_these,
                'annee_premiere_inscription' => $d->date_premiere_inscription?->format('Y'),
                'directeur_these' => $d->directeur_these,
                'co_directeur_these' => $d->co_directeur_these,
                'etablissement_inscription' => $d->etablissement_inscription,
                'laboratoire' => $d->laboratoire,
                'photo_url' => Fichiers::url($d->photo_path),
            ])->values()->all(),
            'competences' => [
                'domaines_expertise' => Fichiers::lignes($centre->domaines_expertise),
                'competences_scientifiques' => Fichiers::lignes($centre->competences_scientifiques),
                'savoir_faire' => Fichiers::lignes($centre->savoir_faire),
                'services_prestations' => Fichiers::lignes($centre->services_prestations),
            ],
            'partenariats' => $partenariats,
            'rapport' => [
                'titre' => $centre->rapport_titre,
                'description' => $centre->rapport_description,
                'fichier_url' => Fichiers::url($centre->rapport_fichier_path),
            ],
            'statistiques' => [
                'chercheurs' => $centre->membres->count(),
                'chercheurs_permanents' => $centre->membres->where('statut', 'permanent')->count(),
                'doctorants' => $centre->doctorants->count(),
                'axes' => $centre->axes->count(),
            ],
        ];
    }

    public static function edition(Centre $centre): array
    {
        $centre->loadMissing(array_merge(self::RELATIONS, ['responsables', 'commentaires.auteur']));

        return [
            'id' => $centre->id,
            'slug' => $centre->slug,
            'nom' => $centre->nom,
            'acronyme' => $centre->acronyme,
            'descripteur' => $centre->descripteur,
            'resume' => $centre->resume,
            'image_url' => Fichiers::url($centre->image_path),
            'video_intro' => MediaCentre::Video->projection($centre, apercu: true),
            'logo' => MediaCentre::Logo->projection($centre, apercu: true),
            'portrait_direction' => MediaCentre::Portrait->projection($centre, apercu: true),
            'direction' => DirectionCentre::pour($centre),
            'image_alt' => $centre->image_alt,
            'accent' => $centre->accent,
            'mots_cles' => $centre->mots_cles ?? [],
            'est_visible' => $centre->est_visible,
            'ordre' => $centre->ordre,
            'statut' => $centre->statut,
            'soumis_at' => $centre->soumis_at?->toIso8601String(),
            'valide_at' => $centre->valide_at?->toIso8601String(),
            'publie_at' => $centre->publie_at?->toIso8601String(),
            'est_publie' => $centre->version_publiee !== null,
            'revisions' => DossierRevision::sections($centre),
            'modifiable' => $centre->estModifiableParResponsable(),
            'presentation' => [
                'presentation_breve' => $centre->presentation_breve,
                'domaine_scientifique' => $centre->domaine_scientifique,
                'ambition_scientifique' => $centre->ambition_scientifique,
                'valeur_ajoutee' => $centre->valeur_ajoutee,
                'contribution_universite_territoire' => $centre->contribution_universite_territoire,
            ],
            'projet_federateur' => $centre->projet_federateur,
            'axes' => $centre->axes->map(fn (Axe $axe) => [
                'id' => $axe->id,
                'intitule' => $axe->intitule,
                'objectifs' => $axe->objectifs,
                'problematiques' => $axe->problematiques,
                'ordre' => $axe->ordre,
                'coordinateurs' => $axe->coordinateurs->map(fn ($c) => $c->only(['id', 'nom', 'prenom', 'grade', 'etablissement', 'expertise']))->values()->all(),
            ])->values()->all(),
            'membres' => $centre->membres->map(fn (Membre $m) => self::membre($m))->values()->all(),
            'doctorants' => $centre->doctorants->map(fn ($d) => [
                'id' => $d->id,
                'nom' => $d->nom,
                'prenom' => $d->prenom,
                'sujet_these' => $d->sujet_these,
                'date_premiere_inscription' => $d->date_premiere_inscription?->format('Y-m-d'),
                'directeur_these' => $d->directeur_these,
                'co_directeur_these' => $d->co_directeur_these,
                'etablissement_inscription' => $d->etablissement_inscription,
                'laboratoire' => $d->laboratoire,
                'photo_url' => Fichiers::url($d->photo_path),
            ])->values()->all(),
            'competences' => [
                'domaines_expertise' => $centre->domaines_expertise,
                'competences_scientifiques' => $centre->competences_scientifiques,
                'savoir_faire' => $centre->savoir_faire,
                'services_prestations' => $centre->services_prestations,
            ],
            'partenariats' => $centre->partenariats->map(fn ($p) => $p->only(['id', 'type', 'contenu', 'ordre']))->values()->all(),
            'rapport' => [
                'titre' => $centre->rapport_titre,
                'description' => $centre->rapport_description,
                'fichier_url' => Fichiers::url($centre->rapport_fichier_path),
            ],
            'responsables' => $centre->responsables->map(fn ($u) => $u->only(['id', 'name', 'email']))->values()->all(),
            'commentaires' => $centre->commentaires->map(fn ($c) => [
                'id' => $c->id,
                'statut' => $c->statut,
                'commentaire' => $c->commentaire,
                'auteur' => $c->auteur?->name,
                'date' => $c->created_at?->toIso8601String(),
            ])->values()->all(),
            'completude' => self::completude($centre),
        ];
    }

    public static function membre(Membre $m): array
    {
        return [
            'id' => $m->id,
            'nom' => $m->nom,
            'prenom' => $m->prenom,
            'grade' => $m->grade,
            'etablissement' => $m->etablissement,
            'laboratoire' => $m->laboratoire,
            'statut' => $m->statut,
            'email' => $m->email,
            'open_research_url' => $m->open_research_url,
            'cv_url' => Fichiers::url($m->cv_path),
            'photo_url' => Fichiers::url($m->photo_path),
            'axe_principal_id' => $m->axe_principal_id,
            'axes_secondaires' => $m->axesSecondaires->pluck('id')->values()->all(),
        ];
    }

    /** Indique quelles sections obligatoires sont remplies. */
    public static function completude(Centre $centre): array
    {
        $champsPresentation = ['presentation_breve', 'domaine_scientifique', 'ambition_scientifique', 'valeur_ajoutee', 'contribution_universite_territoire'];
        $champsManquants = array_values(array_filter($champsPresentation, fn ($champ) => blank($centre->{$champ})));
        $sections = [
            'presentation' => $champsManquants === [],
            'projet_federateur' => filled($centre->projet_federateur),
            'axes' => $centre->axes->isNotEmpty(),
            'membres' => $centre->membres->isNotEmpty(),
            'doctorants' => $centre->doctorants->isNotEmpty(),
            'competences' => filled($centre->domaines_expertise) || filled($centre->competences_scientifiques)
                || filled($centre->savoir_faire) || filled($centre->services_prestations),
            'partenariats' => $centre->partenariats->isNotEmpty(),
            'rapport' => filled($centre->rapport_titre),
        ];

        $obligatoires = ['presentation', 'projet_federateur', 'axes', 'doctorants', 'competences'];
        $manquantes = array_values(array_filter($obligatoires, fn ($s) => ! $sections[$s]));

        return [
            'sections' => $sections,
            'obligatoires_manquantes' => $manquantes,
            'champs_presentation_manquants' => $champsManquants,
            'peut_soumettre' => $manquantes === [],
        ];
    }

    public static function annonce(Annonce $a, bool $avecGestion = false): array
    {
        $data = [
            'id' => $a->id,
            'slug' => $a->slug,
            'type' => $a->type,
            'type_label' => Annonce::TYPES[$a->type] ?? $a->type,
            'titre' => $a->titre,
            'resume' => $a->resume,
            'description' => $a->description,
            'photo_url' => Fichiers::url($a->photo_path),
            'photo_alt' => $a->photo_alt,
            'date_evenement' => $a->date_evenement?->format('Y-m-d'),
            'lieu' => $a->lieu,
            'lien_externe' => $a->lien_externe,
            'publie_at' => $a->publie_at?->toIso8601String(),
            'centre' => $a->relationLoaded('centre') && $a->centre ? [
                'slug' => $a->centre->slug,
                'nom' => $a->centre->nom,
                'acronyme' => $a->centre->acronyme,
            ] : null,
        ];

        if ($avecGestion) {
            $data += [
                'statut' => $a->statut,
                'masquee' => $a->masquee,
                'motif_refus' => $a->motif_refus,
                'soumise_at' => $a->soumise_at?->toIso8601String(),
                'validee_at' => $a->validee_at?->toIso8601String(),
                'auteur' => $a->relationLoaded('auteur') ? $a->auteur?->name : null,
                'created_at' => $a->created_at?->toIso8601String(),
                'updated_at' => $a->updated_at?->toIso8601String(),
            ];
        }

        return $data;
    }
}

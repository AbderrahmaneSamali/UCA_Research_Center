<?php

namespace App\Models;

use App\Support\Fichiers;
use App\Support\MediaCentre;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Centre extends Model
{
    public const STATUT_BROUILLON = 'brouillon';
    public const STATUT_SOUMIS = 'soumis';
    public const STATUT_EN_REVISION = 'en_revision';
    public const STATUT_VALIDE = 'valide';

    public const STATUTS = [
        self::STATUT_BROUILLON,
        self::STATUT_SOUMIS,
        self::STATUT_EN_REVISION,
        self::STATUT_VALIDE,
    ];

    /** Statuts dans lesquels le responsable peut modifier la fiche. */
    public const STATUTS_MODIFIABLES = [self::STATUT_BROUILLON, self::STATUT_EN_REVISION];

    protected $fillable = [
        'slug', 'nom', 'acronyme', 'descripteur', 'resume', 'image_path', 'image_alt', 'accent', 'mots_cles',
        'presentation_breve', 'domaine_scientifique', 'ambition_scientifique', 'valeur_ajoutee',
        'contribution_universite_territoire', 'projet_federateur',
        'domaines_expertise', 'competences_scientifiques', 'savoir_faire', 'services_prestations',
        'rapport_titre', 'rapport_description', 'rapport_fichier_path',
        'video_intro_fichier', 'video_intro_transcription',
        'logo_fichier', 'logo_couleur', 'logo_accent_actif', 'portrait_fichier',
        'est_visible', 'ordre',
    ];

    protected function casts(): array
    {
        return [
            'mots_cles' => 'array',
            'version_publiee' => 'array',
            'soumis_at' => 'datetime',
            'valide_at' => 'datetime',
            'publie_at' => 'datetime',
            'est_visible' => 'boolean',
            'logo_accent_actif' => 'boolean',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'id';
    }

    public function responsables(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    public function axes(): HasMany
    {
        return $this->hasMany(Axe::class)->orderBy('ordre')->orderBy('id');
    }

    public function membres(): HasMany
    {
        return $this->hasMany(Membre::class)->orderBy('nom')->orderBy('prenom');
    }

    public function doctorants(): HasMany
    {
        return $this->hasMany(Doctorant::class)->orderBy('nom')->orderBy('prenom');
    }

    public function partenariats(): HasMany
    {
        return $this->hasMany(Partenariat::class)->orderBy('type')->orderBy('ordre');
    }

    public function annonces(): HasMany
    {
        return $this->hasMany(Annonce::class);
    }

    public function commentaires(): HasMany
    {
        return $this->hasMany(CentreCommentaire::class)->latest();
    }

    /** Centres ayant une version validée, visibles sur le site public. */
    public function scopePublies(Builder $query): Builder
    {
        return $query->whereNotNull('version_publiee')->where('est_visible', true);
    }

    /** Supprime le centre, ses fiches liées et tous ses fichiers. */
    public function supprimerAvecFichiers(): void
    {
        foreach (MediaCentre::cases() as $media) {
            $media->supprimerApresCommit($this->id, $media->fichierCourant($this));
            $media->supprimerAnciennePublication($this, $this->version_publiee);
        }
        Fichiers::supprimerAnciennePublication($this, $this->version_publiee);
        Fichiers::supprimer($this->image_path);
        Fichiers::supprimer($this->rapport_fichier_path);
        foreach ($this->membres as $m) {
            Fichiers::supprimer($m->cv_path);
            Fichiers::supprimer($m->photo_path);
        }
        foreach ($this->doctorants as $d) {
            Fichiers::supprimer($d->photo_path);
        }
        foreach ($this->annonces as $a) {
            Fichiers::supprimer($a->photo_path);
        }
        $this->delete();
    }

    public function estModifiableParResponsable(): bool
    {
        return in_array($this->statut, self::STATUTS_MODIFIABLES, true);
    }
}

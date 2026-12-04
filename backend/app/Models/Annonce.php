<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Annonce extends Model
{
    public const TYPES = [
        'scientifiques' => 'Actualités scientifiques',
        'seminaires' => 'Séminaires',
        'conferences' => 'Conférences',
        'appels_projets' => 'Appels à projets',
        'distinctions' => 'Distinctions',
        'evenements' => 'Événements',
    ];

    /** Written by the responsable, not yet sent. */
    public const STATUT_BROUILLON = 'brouillon';

    /** Sent to the administration, not on the site yet. */
    public const STATUT_EN_ATTENTE = 'en_attente';

    /** Validated by an administrator: on the site. */
    public const STATUT_PUBLIE = 'publie';

    /** Refused by an administrator, with a reason. */
    public const STATUT_REFUSEE = 'refusee';

    public const STATUTS = [
        self::STATUT_BROUILLON, self::STATUT_EN_ATTENTE, self::STATUT_PUBLIE, self::STATUT_REFUSEE,
    ];

    protected $fillable = [
        'type', 'titre', 'resume', 'description', 'photo_path', 'photo_alt',
        'date_evenement', 'lieu', 'lien_externe',
    ];

    protected function casts(): array
    {
        return [
            'date_evenement' => 'date:Y-m-d',
            'publie_at' => 'datetime',
            'soumise_at' => 'datetime',
            'validee_at' => 'datetime',
            'masquee' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Annonce $annonce) {
            if (empty($annonce->slug)) {
                $annonce->slug = static::slugUnique($annonce->titre);
            }
        });
    }

    public static function slugUnique(string $titre): string
    {
        $base = Str::slug($titre) ?: 'annonce';
        $slug = $base;
        $i = 2;
        while (static::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }

    public function centre(): BelongsTo
    {
        return $this->belongsTo(Centre::class);
    }

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function validateur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'validee_par');
    }

    /** Annonces visibles sur le site public : validées par l'administration. */
    public function scopeVisibles(Builder $query): Builder
    {
        return $query->where('statut', self::STATUT_PUBLIE)
            ->where('masquee', false)
            ->whereNotNull('publie_at')
            ->where('publie_at', '<=', now());
    }
}

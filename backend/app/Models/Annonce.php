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

    protected $fillable = [
        'type', 'titre', 'resume', 'description', 'photo_path', 'photo_alt',
        'date_evenement', 'lieu', 'lien_externe',
    ];

    protected function casts(): array
    {
        return [
            'date_evenement' => 'date:Y-m-d',
            'publie_at' => 'datetime',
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

    /** Annonces visibles sur le site public. */
    public function scopeVisibles(Builder $query): Builder
    {
        return $query->where('statut', 'publie')
            ->where('masquee', false)
            ->whereNotNull('publie_at')
            ->where('publie_at', '<=', now());
    }
}

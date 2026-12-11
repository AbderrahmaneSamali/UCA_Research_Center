<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Doctorant extends Model
{
    protected $fillable = [
        'nom', 'prenom', 'sujet_these', 'date_premiere_inscription', 'directeur_these',
        'co_directeur_these', 'etablissement_inscription', 'laboratoire', 'photo_path',
    ];

    protected function casts(): array
    {
        return ['date_premiere_inscription' => 'date:Y-m-d'];
    }

    public function centre(): BelongsTo
    {
        return $this->belongsTo(Centre::class);
    }
}

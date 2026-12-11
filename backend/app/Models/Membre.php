<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Membre extends Model
{
    protected $fillable = [
        'axe_principal_id', 'nom', 'prenom', 'grade', 'etablissement', 'laboratoire',
        'statut', 'email', 'open_research_url', 'cv_path', 'photo_path',
    ];

    public function centre(): BelongsTo
    {
        return $this->belongsTo(Centre::class);
    }

    public function axePrincipal(): BelongsTo
    {
        return $this->belongsTo(Axe::class, 'axe_principal_id');
    }

    public function axesSecondaires(): BelongsToMany
    {
        return $this->belongsToMany(Axe::class, 'axe_membre');
    }
}

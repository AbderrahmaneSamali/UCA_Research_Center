<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Axe extends Model
{
    protected $table = 'axes';

    protected $fillable = ['intitule', 'objectifs', 'problematiques', 'ordre'];

    public function centre(): BelongsTo
    {
        return $this->belongsTo(Centre::class);
    }

    public function coordinateurs(): HasMany
    {
        return $this->hasMany(AxeCoordinateur::class)->orderBy('ordre')->orderBy('id');
    }

    /** Membres dont c'est l'axe principal. */
    public function membresPrincipaux(): HasMany
    {
        return $this->hasMany(Membre::class, 'axe_principal_id');
    }

    /** Membres rattachés à cet axe en tant qu'axe secondaire. */
    public function membresSecondaires(): BelongsToMany
    {
        return $this->belongsToMany(Membre::class, 'axe_membre');
    }
}

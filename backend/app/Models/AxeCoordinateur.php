<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AxeCoordinateur extends Model
{
    protected $table = 'axe_coordinateurs';

    protected $fillable = ['nom', 'prenom', 'grade', 'etablissement', 'expertise', 'ordre'];

    public function axe(): BelongsTo
    {
        return $this->belongsTo(Axe::class);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Partenariat extends Model
{
    public const TYPES = ['academiques', 'socio_economiques', 'reseaux_consortiums'];

    protected $fillable = ['type', 'contenu', 'ordre'];

    public function centre(): BelongsTo
    {
        return $this->belongsTo(Centre::class);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CentreCommentaire extends Model
{
    protected $table = 'centre_commentaires';

    protected $fillable = ['user_id', 'statut', 'commentaire'];

    public function centre(): BelongsTo
    {
        return $this->belongsTo(Centre::class);
    }

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}

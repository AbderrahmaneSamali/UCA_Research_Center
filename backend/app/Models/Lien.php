<?php

namespace App\Models;

use App\Support\LiensPrincipaux;
use Illuminate\Database\Eloquent\Model;

/** A link to a page, listed on the admin « Liens » page. */
class Lien extends Model
{
    protected $table = 'liens';

    protected $fillable = ['rubrique', 'libelle', 'url', 'description', 'position'];

    protected function casts(): array
    {
        return ['position' => 'integer'];
    }

    /** A page of this portal (a path) rather than another site. */
    public function estInterne(): bool
    {
        return str_starts_with($this->url, '/');
    }

    /** @return array<string, mixed> */
    public function serialiser(): array
    {
        return [
            'id' => $this->id,
            'rubrique' => $this->rubrique,
            'libelle' => $this->libelle,
            'url' => $this->url,
            'description' => $this->description,
            'position' => $this->position,
            'interne' => $this->estInterne(),
            'principal' => in_array($this->url, LiensPrincipaux::urls(), true),
        ];
    }
}

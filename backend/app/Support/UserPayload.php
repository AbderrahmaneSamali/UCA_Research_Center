<?php

namespace App\Support;

use App\Models\User;

class UserPayload
{
    public static function make(User $user): array
    {
        $user->loadMissing('centres');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'telephone' => $user->telephone,
            'role' => $user->role,
            'is_active' => $user->is_active,
            'etat' => $user->etatCompte(),
            'invitation_sent_at' => $user->invitation_sent_at?->toIso8601String(),
            'password_set_at' => $user->password_set_at?->toIso8601String(),
            'last_login_at' => $user->last_login_at?->toIso8601String(),
            'created_at' => $user->created_at?->toIso8601String(),
            'centres' => $user->centres->map(fn ($c) => [
                'id' => $c->id,
                'slug' => $c->slug,
                'nom' => $c->nom,
                'acronyme' => $c->acronyme,
                'statut' => $c->statut,
            ])->values()->all(),
        ];
    }
}

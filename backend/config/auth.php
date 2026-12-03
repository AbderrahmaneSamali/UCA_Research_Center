<?php

return [
    'defaults' => [
        'guard' => env('AUTH_GUARD', 'web'),
        'passwords' => env('AUTH_PASSWORD_BROKER', 'users'),
    ],

    'guards' => [
        'web' => [
            'driver' => 'session',
            'provider' => 'users',
        ],
    ],

    'providers' => [
        'users' => [
            'driver' => 'eloquent',
            'model' => env('AUTH_MODEL', App\Models\User::class),
        ],
    ],

    /*
     * Deux « brokers » partagent la même table de jetons :
     *  - users       : mot de passe oublié (lien valable 60 minutes)
     *  - invitations : création du mot de passe après création du compte
     *                  par l'admin (lien valable INVITATION_EXPIRE minutes, 48 h par défaut)
     */
    'passwords' => [
        'users' => [
            'provider' => 'users',
            'table' => 'password_reset_tokens',
            'expire' => 60,
            'throttle' => 60,
        ],
        'invitations' => [
            'provider' => 'users',
            'table' => 'password_reset_tokens',
            'expire' => (int) env('INVITATION_EXPIRE', 2880),
            'throttle' => 0,
        ],
    ],

    'password_timeout' => env('AUTH_PASSWORD_TIMEOUT', 10800),
];

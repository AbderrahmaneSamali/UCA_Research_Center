<?php

return [
    'stateful' => [],
    'guard' => ['web'],
    // Durée maximale d'une connexion, même active : 12 heures. Personne ne
    // reste connecté d'un jour à l'autre (minutes, null = pas de limite).
    'expiration' => env('SANCTUM_EXPIRATION', 60 * 12),
    // Déconnexion après ce nombre de minutes sans aucune requête (2 heures).
    // Chaque requête authentifiée repousse l'échéance.
    'inactivite' => (int) env('SANCTUM_INACTIVITE', 120),
    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', ''),
    'middleware' => [
        'authenticate_session' => Laravel\Sanctum\Http\Middleware\AuthenticateSession::class,
        'encrypt_cookies' => Illuminate\Cookie\Middleware\EncryptCookies::class,
        'validate_csrf_token' => Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ],
];

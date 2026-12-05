<?php

return [
    'stateful' => [],
    'guard' => ['web'],
    // Durée de vie des jetons d'API en minutes (null = pas d'expiration).
    'expiration' => env('SANCTUM_EXPIRATION', 60 * 24 * 7),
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

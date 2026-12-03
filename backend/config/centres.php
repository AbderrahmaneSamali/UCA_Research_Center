<?php

return [
    // URL du site React : utilisée pour construire les liens envoyés par email.
    'frontend_url' => rtrim((string) env('FRONTEND_URL', 'http://localhost:3100'), '/'),

    // Seules les adresses de ce domaine peuvent avoir un compte et recevoir un e-mail.
    'domaine_email' => 'uca.ac.ma',

    // Chemins des pages du frontend appelées depuis les emails.
    'set_password_path' => '/creer-mot-de-passe',
    'reset_password_path' => '/reinitialiser-mot-de-passe',

    // Tailles maximales des fichiers (en kilo-octets).
    'max_image_kb' => 5120,
    'max_cv_kb' => 5120,
    'max_rapport_kb' => 10240,
];

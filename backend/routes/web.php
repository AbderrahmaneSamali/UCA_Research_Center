<?php

use Illuminate\Support\Facades\Route;

Route::get('/{path?}', function () {
    $frontend = public_path('index.html');
    abort_unless(is_file($frontend), 404);

    return response()->file($frontend, ['Cache-Control' => 'no-cache']);
})->where('path', '^(?!api(?:/|$)|storage(?:/|$)|assets(?:/|$)|up$).*');

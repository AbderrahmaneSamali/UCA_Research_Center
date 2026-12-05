<?php

namespace App\Providers;

use App\Models\Centre;
use App\Policies\CentrePolicy;
use App\Support\EmailUca;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(Centre::class, CentrePolicy::class);

        // Règle commune pour tous les mots de passe.
        Password::defaults(fn () => Password::min(10)->letters()->mixedCase()->numbers());

        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));

        // Une session sans activité depuis 2 heures est terminée : le jeton
        // est refusé (401) et l'espace renvoie vers la page de connexion.
        Sanctum::authenticateAccessTokensUsing(
            fn (PersonalAccessToken $token, bool $valide) => $valide && ! self::inactif($token)
        );

        // Aucun e-mail ne part vers une adresse extérieure à l'Université.
        Event::listen(MessageSending::class, [EmailUca::class, 'filtrerEnvoi']);
    }

    /** Vrai si le jeton n'a servi à aucune requête depuis la durée d'inactivité. */
    public static function inactif(PersonalAccessToken $token): bool
    {
        $minutes = (int) config('sanctum.inactivite');
        if ($minutes <= 0) {
            return false;
        }

        return ($token->last_used_at ?? $token->created_at)->lt(now()->subMinutes($minutes));
    }
}

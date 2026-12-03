<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\EssaiEnvoiNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class VerifierConfigurationTest extends TestCase
{
    use RefreshDatabase;

    public function test_sans_administrateur_la_verification_echoue(): void
    {
        $this->artisan('centres:verifier')
            ->expectsOutputToContain('Base de données : connectée, structure à jour')
            ->expectsOutputToContain('aucun compte administrateur actif')
            ->assertFailed();
    }

    public function test_une_adresse_locale_est_signalee_sans_bloquer(): void
    {
        config(['centres.frontend_url' => 'http://127.0.0.1:3200']);
        User::create(['name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);

        $this->artisan('centres:verifier')
            ->expectsOutputToContain('les liens des e-mails ne s’ouvrent que sur ce serveur')
            ->expectsOutputToContain('Administrateur : admin@uca.ac.ma')
            ->assertSuccessful();
    }

    public function test_adresse_https_et_email_d_essai(): void
    {
        Notification::fake();
        config(['centres.frontend_url' => 'https://centres.uca.ac.ma']);
        User::create(['name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);

        $this->artisan('centres:verifier', ['--email' => 'quelquun@gmail.com'])
            ->expectsOutputToContain('Adresse publique : https://centres.uca.ac.ma')
            ->expectsOutputToContain('seules les adresses @uca.ac.ma')
            ->assertFailed();
        Notification::assertNothingSent();

        $this->artisan('centres:verifier', ['--email' => 'admin@uca.ac.ma'])
            ->expectsOutputToContain('E-mail d’essai : envoyé à admin@uca.ac.ma')
            ->assertSuccessful();
        Notification::assertSentTo(new AnonymousNotifiable, EssaiEnvoiNotification::class, function ($n, $canaux, $notifiable) {
            return $notifiable->routes['mail'] === 'admin@uca.ac.ma';
        });
    }

    public function test_le_rendu_de_l_email_d_essai(): void
    {
        $html = (string) (new EssaiEnvoiNotification)->toMail(new AnonymousNotifiable)->render();
        $this->assertStringContainsString('peut envoyer des e-mails', $html);
    }
}

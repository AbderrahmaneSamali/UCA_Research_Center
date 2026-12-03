<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProxyTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_limite_de_connexion_vise_le_visiteur_et_non_le_proxy(): void
    {
        if (blank(env('TRUSTED_PROXIES'))) {
            $this->markTestSkipped('TRUSTED_PROXIES n’est pas défini (il l’est dans compose.yaml).');
        }

        $tentative = fn (string $visiteur) => $this
            ->withServerVariables(['REMOTE_ADDR' => '172.18.0.1'])
            ->withHeader('X-Forwarded-For', $visiteur)
            ->postJson('/api/auth/login', ['email' => 'personne@uca.ac.ma', 'password' => 'mauvais']);

        for ($i = 0; $i < 10; $i++) {
            $tentative('203.0.113.7')->assertStatus(422);
        }
        $tentative('203.0.113.7')->assertStatus(429);

        // Another visitor behind the same proxy can still sign in.
        $tentative('198.51.100.20')->assertStatus(422);
    }
}

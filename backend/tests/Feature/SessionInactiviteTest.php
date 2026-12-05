<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class SessionInactiviteTest extends TestCase
{
    use RefreshDatabase;

    private function connecter(): string
    {
        User::create([
            'name' => 'Amina Benali', 'email' => 'a.benali@uca.ac.ma', 'role' => 'responsable',
            'is_active' => true, 'password' => 'Secret12345A',
        ]);

        return $this->postJson('/api/auth/login', ['email' => 'a.benali@uca.ac.ma', 'password' => 'Secret12345A'])
            ->assertOk()->json('token');
    }

    private function moi(string $jeton)
    {
        // Each call is a fresh request: no user cached by the guard.
        $this->app['auth']->forgetGuards();

        return $this->withToken($jeton)->getJson('/api/auth/me');
    }

    public function test_la_session_se_ferme_apres_deux_heures_sans_activite(): void
    {
        $jeton = $this->connecter();

        $this->travel(121)->minutes();

        $this->moi($jeton)->assertUnauthorized();
    }

    public function test_chaque_requete_repousse_l_echeance(): void
    {
        $jeton = $this->connecter();

        // Active every 100 minutes for more than 6 hours: still signed in.
        foreach (range(1, 4) as $i) {
            $this->travel(100)->minutes();
            $this->moi($jeton)->assertOk();
        }

        $this->travel(121)->minutes();
        $this->moi($jeton)->assertUnauthorized();
    }

    public function test_une_connexion_ne_dure_pas_plus_de_douze_heures_meme_active(): void
    {
        $jeton = $this->connecter();

        // Active every 100 minutes all day long: 11 h 40 min still works.
        foreach (range(1, 7) as $i) {
            $this->travel(100)->minutes();
            $this->moi($jeton)->assertOk();
        }

        $this->travel(21)->minutes();
        $this->moi($jeton)->assertUnauthorized();
    }

    public function test_une_nouvelle_connexion_efface_les_sessions_abandonnees(): void
    {
        $ancien = $this->connecter();
        $this->travel(3)->hours();

        $this->postJson('/api/auth/login', ['email' => 'a.benali@uca.ac.ma', 'password' => 'Secret12345A'])->assertOk();

        $this->assertNull(PersonalAccessToken::findToken($ancien));
        $this->assertSame(1, PersonalAccessToken::count());
    }
}

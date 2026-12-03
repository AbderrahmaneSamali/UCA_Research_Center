<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use App\Notifications\AccesCompteNotification;
use App\Notifications\InvitationNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class InvitationTest extends TestCase
{
    use RefreshDatabase;

    protected function admin(): User
    {
        return User::create([
            'name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin',
            'is_active' => true, 'password' => 'Secret12345A',
        ]);
    }

    public function test_admin_cree_un_responsable_qui_recoit_ses_identifiants_et_se_connecte(): void
    {
        Notification::fake();
        $admin = $this->admin();
        $centre = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle']);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', [
                'name' => 'Amina Benali',
                'email' => 'Amina.Benali@uca.ac.ma',
                'role' => 'responsable',
                'centre_ids' => [$centre->id],
            ])
            ->assertCreated()
            ->assertJsonPath('data.etat', 'actif')
            ->assertJsonPath('data.centres.0.slug', 'ia');

        $user = User::where('email', 'amina.benali@uca.ac.ma')->firstOrFail();

        $motDePasse = null;
        Notification::assertSentTo($user, AccesCompteNotification::class, function ($n) use (&$motDePasse) {
            $motDePasse = $n->motDePasse;

            return true;
        });

        // Strong: 16 characters in four groups, all three character classes.
        $this->assertMatchesRegularExpression('/^[A-Za-z2-9]{4}(-[A-Za-z2-9]{4}){3}$/', $motDePasse);
        $this->assertMatchesRegularExpression('/[a-z]/', $motDePasse);
        $this->assertMatchesRegularExpression('/[A-Z]/', $motDePasse);
        $this->assertMatchesRegularExpression('/\d/', $motDePasse);

        app('auth')->forgetGuards();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => $motDePasse])
            ->assertOk()
            ->assertJsonPath('user.role', 'responsable');

        // The e-mail shows the address, the password and the sign-in button.
        $html = (string) (new AccesCompteNotification($motDePasse))->toMail($user)->render();
        $this->assertStringContainsString($motDePasse, $html);
        $this->assertStringContainsString('amina.benali@uca.ac.ma', $html);
        $this->assertStringContainsString('Se connecter', $html);
        $this->assertStringContainsString('Intelligence artificielle', $html);
    }

    public function test_un_mot_de_passe_genere_n_est_jamais_remplace_par_l_admin(): void
    {
        Notification::fake();
        $admin = $this->admin();
        $avec = User::create(['name' => 'R', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $sans = User::create(['name' => 'S', 'email' => 's@uca.ac.ma', 'role' => 'responsable', 'is_active' => true]);

        // An account that already has a password keeps it.
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/users/'.$avec->id.'/acces')->assertStatus(422);
        Notification::assertNotSentTo($avec, AccesCompteNotification::class);

        // An account without one gets its password, once.
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/users/'.$sans->id.'/acces')->assertOk();
        Notification::assertSentToTimes($sans, AccesCompteNotification::class, 1);
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/users/'.$sans->id.'/acces')->assertStatus(422);
        Notification::assertSentToTimes($sans, AccesCompteNotification::class, 1);

        app('auth')->forgetGuards();
        $this->postJson('/api/auth/login', ['email' => $avec->email, 'password' => 'Secret12345A'])->assertOk();
    }

    public function test_le_responsable_change_son_mot_de_passe_depuis_son_espace(): void
    {
        $user = User::create(['name' => 'R', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $ici = $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'Secret12345A'])->json('token');
        $ailleurs = $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'Secret12345A'])->json('token');
        $this->assertSame(2, $user->tokens()->count());

        $changer = fn (array $donnees) => $this->withToken($ici)->putJson('/api/auth/password', $donnees);

        $changer(['current_password' => 'Mauvais12345A', 'password' => 'Nouveau2026Mdp', 'password_confirmation' => 'Nouveau2026Mdp'])
            ->assertStatus(422)->assertJsonValidationErrors('current_password');
        $changer(['current_password' => 'Secret12345A', 'password' => 'Secret12345A', 'password_confirmation' => 'Secret12345A'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $changer(['current_password' => 'Secret12345A', 'password' => 'court', 'password_confirmation' => 'court'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $changer(['current_password' => 'Secret12345A', 'password' => 'Nouveau2026Mdp', 'password_confirmation' => 'Nouveau2026Mdp'])
            ->assertOk();

        // This session stays open, the other one is closed.
        $this->assertSame(1, $user->tokens()->count());
        $this->assertNotNull(\Laravel\Sanctum\PersonalAccessToken::findToken($ici));
        $this->assertNull(\Laravel\Sanctum\PersonalAccessToken::findToken($ailleurs));

        app('auth')->forgetGuards();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'Secret12345A'])->assertStatus(422);
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'Nouveau2026Mdp'])->assertOk();
    }

    public function test_un_ancien_lien_d_invitation_permet_toujours_de_creer_son_mot_de_passe(): void
    {
        Notification::fake();
        $user = User::create(['name' => 'Amina Benali', 'email' => 'amina.benali@uca.ac.ma', 'role' => 'responsable', 'is_active' => true]);
        $user->envoyerInvitation();
        $this->assertNull($user->fresh()->password);

        $token = null;
        Notification::assertSentTo($user, InvitationNotification::class, function ($n) use (&$token) {
            $token = $n->token;

            return true;
        });

        // Connexion impossible avant l'activation
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'x'])->assertStatus(422);

        $this->postJson('/api/auth/check-token', ['token' => $token, 'email' => $user->email])
            ->assertOk()->assertJson(['valide' => true, 'type' => 'invitation']);

        $this->postJson('/api/auth/reset-password', [
            'token' => $token,
            'email' => $user->email,
            'password' => 'NouveauMdp2026',
            'password_confirmation' => 'NouveauMdp2026',
        ])->assertOk();

        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'NouveauMdp2026'])
            ->assertOk()
            ->assertJsonPath('user.role', 'responsable')
            ->assertJsonStructure(['token']);
    }

    public function test_un_responsable_ne_peut_pas_acceder_a_l_admin(): void
    {
        $resp = User::create(['name' => 'R', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);

        $this->actingAs($resp, 'sanctum')->getJson('/api/admin/users')->assertForbidden();
    }
}

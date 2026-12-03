<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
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

    public function test_admin_cree_un_responsable_qui_recoit_une_invitation_puis_cree_son_mot_de_passe(): void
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
            ->assertJsonPath('data.etat', 'invitation_en_attente')
            ->assertJsonPath('data.centres.0.slug', 'ia');

        $user = User::where('email', 'amina.benali@uca.ac.ma')->firstOrFail();
        $this->assertNull($user->password);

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

<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use App\Notifications\AccesCompteNotification;
use App\Notifications\AffectationCentreNotification;
use App\Notifications\InvitationNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AffectationTest extends TestCase
{
    use RefreshDatabase;

    protected function admin(): User
    {
        return User::create([
            'name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin',
            'is_active' => true, 'password' => 'Secret12345A',
        ]);
    }

    protected function responsable(bool $active = true): User
    {
        return User::create([
            'name' => 'Amina Benali', 'email' => 'amina@uca.ac.ma', 'role' => 'responsable',
            'is_active' => true, 'password' => $active ? 'Secret12345A' : null,
        ]);
    }

    public function test_un_responsable_actif_est_prevenu_des_seuls_centres_ajoutes(): void
    {
        Notification::fake();
        $ia = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle', 'acronyme' => 'IA']);
        $eau = Centre::forceCreate(['slug' => 'eau', 'nom' => 'Eau et climat']);
        $user = $this->responsable();
        $user->centres()->sync([$ia->id]);

        $this->actingAs($this->admin(), 'sanctum')
            ->putJson('/api/admin/users/'.$user->id, ['centre_ids' => [$ia->id, $eau->id]])
            ->assertOk()
            ->assertJsonPath('message', 'Compte mis à jour.');

        Notification::assertSentTo($user, AffectationCentreNotification::class,
            fn ($n) => $n->centres->pluck('id')->all() === [$eau->id]);
        Notification::assertNotSentTo($user, InvitationNotification::class);
    }

    public function test_aucun_email_quand_les_centres_ne_changent_pas(): void
    {
        Notification::fake();
        $ia = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle']);
        $user = $this->responsable();
        $user->centres()->sync([$ia->id]);

        $this->actingAs($this->admin(), 'sanctum')
            ->putJson('/api/admin/users/'.$user->id, ['name' => 'Amina Benali', 'centre_ids' => [$ia->id]])
            ->assertOk();

        Notification::assertNothingSentTo($user);
    }

    public function test_un_compte_sans_mot_de_passe_recoit_ses_identifiants(): void
    {
        Notification::fake();
        $ia = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle']);
        $user = $this->responsable(active: false);

        $this->actingAs($this->admin(), 'sanctum')
            ->putJson('/api/admin/users/'.$user->id, ['centre_ids' => [$ia->id]])
            ->assertOk();

        Notification::assertSentTo($user, AccesCompteNotification::class);
        $this->assertTrue($user->fresh()->hasPassword());
        Notification::assertNotSentTo($user, AffectationCentreNotification::class);
    }

    public function test_ajouter_un_responsable_depuis_la_fiche_du_centre_le_previent(): void
    {
        Notification::fake();
        $ia = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle']);
        $user = $this->responsable();
        $admin = $this->admin();

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/centres/'.$ia->id, ['nom' => 'Intelligence artificielle', 'responsable_ids' => [$user->id]])
            ->assertOk();

        Notification::assertSentTo($user, AffectationCentreNotification::class,
            fn ($n) => $n->centres->pluck('id')->all() === [$ia->id]);

        // Removing the manager sends nothing.
        Notification::fake();
        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/centres/'.$ia->id, ['nom' => 'Intelligence artificielle', 'responsable_ids' => []])
            ->assertOk();
        Notification::assertNothingSent();
    }

    public function test_l_email_porte_le_logo_le_centre_et_le_lien_vers_l_espace(): void
    {
        $ia = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle', 'acronyme' => 'IA']);
        $user = $this->responsable();

        $mail = (new AffectationCentreNotification(collect([$ia])))->toMail($user);
        $html = (string) $mail->render();

        $this->assertSame('Nouveau centre à gérer : IA — UCA', $mail->subject);
        $this->assertStringContainsString('IA — Intelligence artificielle', $html);
        $this->assertStringContainsString('Ouvrir mon espace', $html);
        $this->assertStringContainsString(e(config('centres.frontend_url').'/espace-centre/'.$ia->id), $html);
        $this->assertStringContainsString('data:image/png;base64,', $html);
        $this->assertStringContainsString('amina@uca.ac.ma', $html);
    }
}

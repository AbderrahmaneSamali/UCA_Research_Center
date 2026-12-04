<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use App\Notifications\StatutCentreNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class StatutSansEmailTest extends TestCase
{
    use RefreshDatabase;

    private function preparer(): array
    {
        $admin = User::create(['name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);
        $responsable = User::create(['name' => 'Resp', 'email' => 'resp@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $centre = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle', 'statut' => Centre::STATUT_SOUMIS]);
        $centre->responsables()->attach($responsable);

        return [$admin, $centre];
    }

    public function test_la_decision_est_enregistree_meme_si_le_serveur_d_envoi_est_injoignable(): void
    {
        [$admin, $centre] = $this->preparer();
        // Nothing listens on port 9: every send fails at once.
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 9,
            'mail.mailers.smtp.timeout' => 2,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/centres/{$centre->id}/statut", ['statut' => 'en_revision', 'commentaire' => 'Compléter les axes.'])
            ->assertOk()
            ->assertJsonPath('message', 'Fiche renvoyée au responsable pour modification. L’e-mail de notification n’a pas pu être envoyé à resp@uca.ac.ma.');

        $this->assertSame(Centre::STATUT_EN_REVISION, $centre->fresh()->statut);
        $this->assertSame('Compléter les axes.', $centre->commentaires()->latest('id')->value('commentaire'));

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/centres/{$centre->id}/statut", ['statut' => 'valide'])
            ->assertOk();
        $this->assertSame(Centre::STATUT_VALIDE, $centre->fresh()->statut);
        $this->assertNotNull($centre->fresh()->version_publiee);
    }

    public function test_sans_probleme_d_envoi_le_message_reste_simple(): void
    {
        Notification::fake();
        [$admin, $centre] = $this->preparer();

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/centres/{$centre->id}/statut", ['statut' => 'valide'])
            ->assertOk()
            ->assertJsonPath('message', 'Fiche validée et publiée sur le site.');
        Notification::assertSentTo(User::where('email', 'resp@uca.ac.ma')->first(), StatutCentreNotification::class);
    }
}

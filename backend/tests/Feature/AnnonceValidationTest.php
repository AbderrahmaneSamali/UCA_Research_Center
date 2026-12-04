<?php

namespace Tests\Feature;

use App\Models\Annonce;
use App\Models\Centre;
use App\Models\User;
use App\Notifications\AnnonceDecisionNotification;
use App\Notifications\AnnonceSoumiseNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AnnonceValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $resp;

    private Centre $centre;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        $this->admin = User::create(['name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);
        $this->resp = User::create(['name' => 'Resp', 'email' => 'resp@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        // A published centre: its validated annonces show in the news.
        $this->centre = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle', 'version_publiee' => ['nom' => 'Intelligence artificielle'], 'est_visible' => true]);
        $this->centre->responsables()->attach($this->resp);
    }

    private function envoyer(array $champs = []): int
    {
        return $this->actingAs($this->resp, 'sanctum')
            ->postJson("/api/espace/centres/{$this->centre->id}/annonces", $champs + [
                'type' => 'seminaires', 'titre' => 'Séminaire IA', 'statut' => 'publie',
            ])
            ->assertCreated()
            ->json('data.id');
    }

    public function test_une_annonce_du_responsable_attend_la_validation_avant_d_etre_publiee(): void
    {
        $id = $this->envoyer();

        $this->assertSame(Annonce::STATUT_EN_ATTENTE, Annonce::find($id)->statut);
        $this->getJson('/api/annonces')->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson('/api/annonces/seminaire-ia')->assertNotFound();
        Notification::assertSentTo($this->admin, AnnonceSoumiseNotification::class);

        // Le responsable ne peut pas valider lui-même
        $this->putJson("/api/admin/annonces/{$id}/decision", ['decision' => 'valider'])->assertForbidden();

        $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/admin/annonces')
            ->assertOk()
            ->assertJsonPath('en_attente', 1)
            ->assertJsonPath('data.0.statut', 'en_attente');

        $this->putJson("/api/admin/annonces/{$id}/decision", ['decision' => 'valider'])
            ->assertOk()
            ->assertJsonPath('data.statut', 'publie')
            ->assertJsonPath('message', 'Annonce validée et publiée sur le site.');

        $this->getJson('/api/annonces')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/annonces/seminaire-ia')->assertOk()->assertJsonPath('data.titre', 'Séminaire IA');
        Notification::assertSentTo($this->resp, AnnonceDecisionNotification::class);
    }

    public function test_un_refus_exige_un_motif_et_l_annonce_reste_hors_du_site(): void
    {
        $id = $this->envoyer();
        $this->actingAs($this->admin, 'sanctum');

        $this->putJson("/api/admin/annonces/{$id}/decision", ['decision' => 'refuser'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('motif');

        $this->putJson("/api/admin/annonces/{$id}/decision", ['decision' => 'refuser', 'motif' => 'Ajoutez la date.'])
            ->assertOk()
            ->assertJsonPath('data.statut', 'refusee')
            ->assertJsonPath('data.motif_refus', 'Ajoutez la date.');
        $this->getJson('/api/annonces')->assertJsonPath('meta.total', 0);

        // Corrected and sent again: waiting again, reason cleared.
        $this->actingAs($this->resp, 'sanctum')
            ->postJson("/api/espace/annonces/{$id}", [
                'type' => 'seminaires', 'titre' => 'Séminaire IA', 'date_evenement' => '2026-12-20', 'statut' => 'publie',
            ])
            ->assertOk()
            ->assertJsonPath('data.statut', 'en_attente')
            ->assertJsonPath('data.motif_refus', null);
    }

    public function test_une_annonce_publiee_modifiee_repart_en_validation(): void
    {
        $id = $this->envoyer();
        $this->actingAs($this->admin, 'sanctum')->putJson("/api/admin/annonces/{$id}/decision", ['decision' => 'valider'])->assertOk();
        $this->getJson('/api/annonces')->assertJsonPath('meta.total', 1);

        $this->actingAs($this->resp, 'sanctum')
            ->postJson("/api/espace/annonces/{$id}", ['type' => 'seminaires', 'titre' => 'Titre modifié', 'statut' => 'publie'])
            ->assertOk()
            ->assertJsonPath('data.statut', 'en_attente')
            ->assertJsonPath('message', 'Modifications envoyées à l’administration. L’annonce est retirée du site jusqu’à leur validation.');

        $this->getJson('/api/annonces')->assertJsonPath('meta.total', 0);
    }

    public function test_un_brouillon_ne_part_pas_en_validation(): void
    {
        $id = $this->envoyer(['statut' => 'brouillon']);

        $this->assertSame(Annonce::STATUT_BROUILLON, Annonce::find($id)->statut);
        Notification::assertNothingSent();
        $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/admin/annonces/{$id}/decision", ['decision' => 'valider'])
            ->assertUnprocessable();
    }

    public function test_un_administrateur_qui_gere_un_centre_publie_directement(): void
    {
        $this->centre->responsables()->attach($this->admin);

        $this->actingAs($this->admin, 'sanctum')
            ->postJson("/api/espace/centres/{$this->centre->id}/annonces", [
                'type' => 'conferences', 'titre' => 'Conférence', 'statut' => 'publie',
            ])
            ->assertCreated()
            ->assertJsonPath('data.statut', 'publie');

        $this->getJson('/api/annonces')->assertJsonPath('meta.total', 1);
    }
}

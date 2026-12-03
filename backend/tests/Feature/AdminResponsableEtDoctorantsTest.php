<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use App\Notifications\AffectationCentreNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminResponsableEtDoctorantsTest extends TestCase
{
    use RefreshDatabase;

    protected function admin(string $email = 'admin@uca.ac.ma'): User
    {
        return User::create([
            'name' => 'Admin', 'email' => $email, 'role' => 'admin',
            'is_active' => true, 'password' => 'Secret12345A',
        ]);
    }

    public function test_un_administrateur_peut_aussi_etre_responsable_de_centres(): void
    {
        Notification::fake();
        $ia = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle']);
        $eau = Centre::forceCreate(['slug' => 'eau', 'nom' => 'Eau et climat']);
        $moi = $this->admin();
        $collegue = $this->admin('collegue@uca.ac.ma');

        // From the Accounts page.
        $this->actingAs($moi, 'sanctum')
            ->putJson('/api/admin/users/'.$collegue->id, ['centre_ids' => [$ia->id]])
            ->assertOk()
            ->assertJsonPath('data.role', 'admin')
            ->assertJsonPath('data.centres.0.slug', 'ia');
        Notification::assertSentTo($collegue, AffectationCentreNotification::class);

        // From the centre's own page.
        $this->actingAs($moi, 'sanctum')
            ->putJson('/api/admin/centres/'.$eau->id, ['nom' => 'Eau et climat', 'responsable_ids' => [$collegue->id]])
            ->assertOk();
        $this->assertEqualsCanonicalizing([$ia->id, $eau->id], $collegue->centres()->pluck('centres.id')->all());

        // « Mes centres » lists only their centres; the admin list still shows all.
        $this->actingAs($collegue, 'sanctum')->getJson('/api/espace/centres?miens=1')
            ->assertOk()->assertJsonCount(2, 'data');
        $autre = Centre::forceCreate(['slug' => 'sante', 'nom' => 'Santé']);
        $this->actingAs($collegue, 'sanctum')->getJson('/api/espace/centres?miens=1')->assertJsonCount(2, 'data');
        $this->actingAs($collegue, 'sanctum')->getJson('/api/espace/centres')->assertJsonCount(3, 'data');
        $this->assertNotNull($autre);
    }

    public function test_seuls_le_nom_et_le_prenom_d_un_doctorant_sont_obligatoires(): void
    {
        $centre = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle']);
        $admin = $this->admin();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/espace/centres/'.$centre->id.'/doctorants', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['nom', 'prenom'])
            ->assertJsonMissingValidationErrors(['sujet_these', 'directeur_these', 'etablissement_inscription', 'date_premiere_inscription']);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/espace/centres/'.$centre->id.'/doctorants', [
                'nom' => 'Alaoui', 'prenom' => 'Sara',
                'sujet_these' => '', 'directeur_these' => '', 'etablissement_inscription' => '', 'date_premiere_inscription' => '',
            ])
            ->assertCreated();

        $doctorant = $centre->doctorants()->firstOrFail();
        $this->assertSame('Alaoui', $doctorant->nom);
        $this->assertNull($doctorant->sujet_these);
        $this->assertNull($doctorant->directeur_these);
        $this->assertNull($doctorant->etablissement_inscription);
        $this->assertNull($doctorant->date_premiere_inscription);
    }
}

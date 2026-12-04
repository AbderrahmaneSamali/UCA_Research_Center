<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CentreWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_apercu_prive_et_ecriture_conditionnelle_du_dossier(): void
    {
        $responsable = User::create(['name' => 'Resp', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $autre = User::create(['name' => 'Autre', 'email' => 'o@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $centre = Centre::forceCreate(['slug' => 'test', 'nom' => 'Centre privé']);
        $centre->responsables()->attach($responsable);
        $fiche = "/api/espace/centres/{$centre->id}";

        $this->getJson($fiche.'/apercu')->assertUnauthorized();
        $this->actingAs($autre, 'sanctum')->getJson($fiche.'/apercu')->assertForbidden();
        $this->actingAs($responsable, 'sanctum');
        $apercu = $this->getJson($fiche.'/apercu')->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonMissingPath('data.responsables')
            ->assertJsonPath('completude.champs_presentation_manquants.0', 'presentation_breve');
        $apercuInitial = $apercu->json('revision');
        $revisions = $this->getJson($fiche)->assertOk()->json('data.revisions');

        $this->putJson($fiche.'/projet-federateur', ['projet_federateur' => 'Premier texte'], ['If-Match' => '"'.$revisions['projet'].'"'])
            ->assertOk();
        $this->putJson($fiche.'/projet-federateur', ['projet_federateur' => 'Texte concurrent'], ['If-Match' => '"'.$revisions['projet'].'"'])
            ->assertConflict();
        $this->putJson($fiche.'/competences', ['domaines_expertise' => 'Environnement'], ['If-Match' => '"'.$revisions['competences'].'"'])
            ->assertOk();
        $this->postJson($fiche.'/soumettre', [], ['If-Match' => '"'.$apercuInitial.'"'])->assertConflict();
        $this->getJson($fiche.'/apercu')->assertOk()->assertJsonPath('data.projet_federateur', 'Premier texte');
        $this->getJson('/api/centres/test')->assertNotFound();
    }

    public function test_image_publiee_reste_disponible_pendant_la_revision(): void
    {
        Notification::fake();
        Storage::fake('public');

        $admin = User::create(['name' => 'Admin', 'email' => 'a@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);
        $responsable = User::create(['name' => 'Resp', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $centre = Centre::forceCreate(['slug' => 'ia', 'nom' => 'IA']);
        $centre->responsables()->attach($responsable);
        $espace = "/api/espace/centres/{$centre->id}";
        $administration = "/api/admin/centres/{$centre->id}";

        $this->actingAs($responsable, 'sanctum')->post($espace.'/image', [
            'image' => UploadedFile::fake()->image('publiee.png'),
        ])->assertOk();
        $ancienneImage = $centre->fresh()->image_path;
        $this->actingAs($admin, 'sanctum')->putJson($administration.'/statut', ['statut' => 'valide'])->assertOk();

        $this->actingAs($responsable, 'sanctum')->postJson($espace.'/reouvrir')->assertOk();
        $this->post($espace.'/image', ['image' => UploadedFile::fake()->image('brouillon.png')])->assertOk();
        $nouvelleImage = $centre->fresh()->image_path;
        Storage::disk('public')->assertExists([$ancienneImage, $nouvelleImage]);

        $this->actingAs($admin, 'sanctum')->putJson($administration.'/statut', ['statut' => 'valide'])->assertOk();
        Storage::disk('public')->assertMissing($ancienneImage);
        Storage::disk('public')->assertExists($nouvelleImage);
    }

    public function test_cycle_complet_saisie_soumission_validation_publication(): void
    {
        Notification::fake();

        $admin = User::create(['name' => 'Admin', 'email' => 'a@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);
        $resp = User::create(['name' => 'Resp', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $autre = User::create(['name' => 'Autre', 'email' => 'o@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $centre = Centre::forceCreate(['slug' => 'ia', 'nom' => 'IA']);
        $centre->responsables()->attach($resp);

        // Un autre responsable ne peut pas modifier ce centre
        $this->actingAs($autre, 'sanctum')
            ->putJson("/api/espace/centres/{$centre->id}/projet-federateur", ['projet_federateur' => 'x'])
            ->assertForbidden();

        $this->actingAs($resp, 'sanctum');

        $this->putJson("/api/espace/centres/{$centre->id}/presentation", [
            'nom' => 'Centre IA',
            'presentation_breve' => 'p', 'domaine_scientifique' => 'd', 'ambition_scientifique' => 'a',
            'valeur_ajoutee' => 'v', 'contribution_universite_territoire' => 'c',
        ])->assertOk();
        $this->putJson("/api/espace/centres/{$centre->id}/projet-federateur", ['projet_federateur' => 'Projet'])->assertOk();
        $this->postJson("/api/espace/centres/{$centre->id}/axes", [
            'intitule' => 'Axe 1', 'objectifs' => "o1\no2",
            'coordinateurs' => [['nom' => 'El Amrani', 'prenom' => 'Youssef', 'grade' => 'PES']],
        ])->assertCreated();
        $this->postJson("/api/espace/centres/{$centre->id}/doctorants", [
            'nom' => 'Alaoui', 'prenom' => 'Mehdi', 'sujet_these' => 'Eau', 'date_premiere_inscription' => '2024-10-01',
            'directeur_these' => 'Y. El Amrani', 'etablissement_inscription' => 'UCA',
        ])->assertCreated();
        $this->putJson("/api/espace/centres/{$centre->id}/competences", ['domaines_expertise' => 'IA'])->assertOk();

        $revision = $this->getJson("/api/espace/centres/{$centre->id}/apercu")->assertOk()->json('revision');
        $this->postJson("/api/espace/centres/{$centre->id}/soumettre", [], ['If-Match' => '"'.$revision.'"'])
            ->assertOk()->assertJsonPath('data.statut', 'soumis');

        // Fiche verrouillée après soumission
        $this->putJson("/api/espace/centres/{$centre->id}/projet-federateur", ['projet_federateur' => 'x'])->assertForbidden();

        // Pas encore publiée
        $this->getJson('/api/centres/ia')->assertNotFound();

        // Une annonce attend la validation de l'administration
        $annonceId = $this->postJson("/api/espace/centres/{$centre->id}/annonces", [
            'type' => 'seminaires', 'titre' => 'Séminaire IA', 'statut' => 'publie',
        ])->assertCreated()->assertJsonPath('data.statut', 'en_attente')->json('data.id');
        $this->getJson('/api/annonces')->assertOk()->assertJsonPath('meta.total', 0);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/centres/{$centre->id}/statut", ['statut' => 'valide'])
            ->assertOk();
        $this->putJson("/api/admin/annonces/{$annonceId}/decision", ['decision' => 'valider'])->assertOk();

        $this->getJson('/api/centres/ia')
            ->assertOk()
            ->assertJsonPath('data.nom', 'Centre IA')
            ->assertJsonPath('data.axes.0.objectifs', ['o1', 'o2'])
            ->assertJsonPath('data.gouvernance.0.nom', 'El Amrani')
            ->assertJsonPath('data.annonces.0.titre', 'Séminaire IA');

        $this->getJson('/api/annonces')->assertOk()->assertJsonPath('meta.total', 1);

        // Réouverture : la version publiée reste en ligne
        $this->actingAs($resp, 'sanctum')->postJson("/api/espace/centres/{$centre->id}/reouvrir")->assertOk();
        $this->putJson("/api/espace/centres/{$centre->id}/presentation", [
            'nom' => 'Nouveau nom',
        ])->assertOk();
        $this->getJson('/api/centres/ia')->assertJsonPath('data.nom', 'Centre IA');
    }
}

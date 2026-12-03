<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CentreVideoTest extends TestCase
{
    use RefreshDatabase;

    public function test_video_privee_puis_publique_et_conservee_pendant_la_revision(): void
    {
        Storage::fake('local');
        $admin = User::create(['name' => 'Admin', 'email' => 'a@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);
        $responsable = User::create(['name' => 'Resp', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $centre = Centre::forceCreate(['slug' => 'video-demo', 'nom' => 'Centre Démo']);
        $centre->responsables()->attach($responsable);
        $fiche = "/api/espace/centres/{$centre->id}";
        $adminFiche = "/api/admin/centres/{$centre->id}";
        $publicFiche = '/api/centres/video-demo';

        $this->actingAs($responsable, 'sanctum')->post($fiche.'/video', [
            'video' => UploadedFile::fake()->image('image.png'),
            'transcription' => 'Texte',
        ], ['Accept' => 'application/json'])->assertUnprocessable();
        $this->post($fiche.'/video', [
            'video' => UploadedFile::fake()->create('intro.mp4', 1, 'video/mp4'),
            'transcription' => 'Première présentation.',
        ], ['Accept' => 'application/json'])->assertOk();
        $nom = $centre->fresh()->video_intro_fichier;
        $publicUrl = "/api/centres/{$centre->id}/video/{$nom}";
        $apercuUrl = $this->getJson($fiche.'/apercu')->assertOk()
            ->assertJsonPath('data.video_intro.transcription', 'Première présentation.')
            ->json('data.video_intro.url');
        $this->get($apercuUrl)->assertOk()->assertHeader('Content-Type', 'video/mp4');
        $this->get(explode('?', $apercuUrl)[0])->assertForbidden();
        $this->get($publicUrl)->assertNotFound();

        $this->actingAs($admin, 'sanctum')->putJson($adminFiche.'/statut', ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->getJson($publicFiche)->assertJsonPath('data.video_intro.url', $publicUrl);
        $this->get($publicUrl)->assertOk()->assertHeader('Content-Type', 'video/mp4');
        $this->actingAs($responsable, 'sanctum')->postJson($fiche.'/reouvrir')->assertOk();
        $this->post($fiche.'/video', [
            'video' => UploadedFile::fake()->create('nouvelle.webm', 1, 'video/webm'),
            'transcription' => 'Deuxième présentation.',
        ], ['Accept' => 'application/json'])->assertOk();
        $nouveau = $centre->fresh()->video_intro_fichier;
        $nouveauPublicUrl = "/api/centres/{$centre->id}/video/{$nouveau}";
        $this->get($nouveauPublicUrl)->assertNotFound();
        $this->get($publicUrl)->assertOk();
        $this->getJson($publicFiche)->assertJsonPath('data.video_intro.transcription', 'Première présentation.');

        $this->actingAs($admin, 'sanctum')->putJson($adminFiche.'/statut', ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->get($publicUrl)->assertNotFound();
        $this->get($nouveauPublicUrl)->assertOk()->assertHeader('Content-Type', 'video/webm');
        $this->actingAs($responsable, 'sanctum')->postJson($fiche.'/reouvrir')->assertOk();
        $this->deleteJson($fiche.'/video')->assertOk()->assertJsonPath('data.video_intro', null);
        $this->get($nouveauPublicUrl)->assertOk();
        $this->actingAs($admin, 'sanctum')->putJson($adminFiche.'/statut', ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->get($nouveauPublicUrl)->assertNotFound();
        $this->getJson($publicFiche)->assertJsonPath('data.video_intro', null);
    }
}

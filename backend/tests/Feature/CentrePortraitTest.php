<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CentrePortraitTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_photo_de_la_direction_suit_la_validation_de_la_fiche(): void
    {
        Storage::fake('local');
        $admin = User::create(['name' => 'Admin', 'email' => 'a@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);
        $responsable = User::create(['name' => 'Resp', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $centre = Centre::forceCreate(['slug' => 'd2t-m', 'nom' => 'D2T-M', 'acronyme' => 'D2T-M']);
        $centre->responsables()->attach($responsable);
        $fiche = "/api/espace/centres/{$centre->id}";
        $statut = "/api/admin/centres/{$centre->id}/statut";
        $public = '/api/centres/d2t-m';

        $this->actingAs($responsable, 'sanctum');
        // The editor names the director whose photo is asked for.
        $this->getJson($fiche)->assertOk()->assertJsonPath('data.direction.0.nom', 'Zahi')
            ->assertJsonPath('data.portrait_direction', null);
        $this->postJson($fiche.'/portrait', [])->assertUnprocessable();
        $this->post($fiche.'/portrait', ['portrait' => $this->photo(100)], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors('portrait');
        $this->post($fiche.'/portrait', ['portrait' => $this->photo(400)], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('message', 'Photo de la direction enregistrée.');

        // Private until the fiche is validated.
        $apercu = $this->getJson($fiche.'/apercu')->assertOk()->json('data.portrait_direction.url');
        $url = "/api/centres/{$centre->id}/portrait/{$centre->fresh()->portrait_fichier}";
        $this->get($apercu)->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $this->get($url)->assertNotFound();

        $this->actingAs($admin, 'sanctum')->putJson($statut, ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->getJson($public)->assertJsonPath('data.portrait_direction.url', $url)
            ->assertJsonPath('data.direction.0.nom', 'Zahi');
        $this->get($url)->assertOk();

        // Removed: the published photo stays until the next validation.
        $this->actingAs($responsable, 'sanctum')->postJson($fiche.'/reouvrir')->assertOk();
        $this->deleteJson($fiche.'/portrait')->assertOk()->assertJsonPath('data.portrait_direction', null);
        $this->get($url)->assertOk();
        $this->actingAs($admin, 'sanctum')->putJson($statut, ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->get($url)->assertNotFound();
        $this->getJson($public)->assertJsonPath('data.portrait_direction', null);
    }

    public function test_un_autre_responsable_ne_peut_pas_changer_la_photo(): void
    {
        Storage::fake('local');
        $autre = User::create(['name' => 'Autre', 'email' => 'x@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $centre = Centre::forceCreate(['slug' => 'eau', 'nom' => 'Eau']);

        $this->actingAs($autre, 'sanctum')
            ->post("/api/espace/centres/{$centre->id}/portrait", ['portrait' => $this->photo(400)], ['Accept' => 'application/json'])
            ->assertForbidden();
    }

    private function photo(int $cote): UploadedFile
    {
        $image = imagecreatetruecolor($cote, $cote);
        imagefill($image, 0, 0, imagecolorallocate($image, 140, 90, 70));
        ob_start();
        imagejpeg($image);

        return UploadedFile::fake()->createWithContent('portrait.jpg', ob_get_clean());
    }
}

<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CentreLogoTest extends TestCase
{
    use RefreshDatabase;

    public function test_accents_facultatifs_et_logo_public_fige(): void
    {
        Storage::fake('local');
        $admin = User::create(['name' => 'Admin', 'email' => 'a@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);
        $responsable = User::create(['name' => 'Resp', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $centre = Centre::forceCreate(['slug' => 'demo-logo', 'nom' => 'Centre Démo']);
        $centre->responsables()->attach($responsable);
        $fiche = "/api/espace/centres/{$centre->id}";
        $statut = "/api/admin/centres/{$centre->id}/statut";
        $public = '/api/centres/demo-logo';

        $this->actingAs($responsable, 'sanctum');
        $this->postJson($fiche.'/logo', ['accent_actif' => true])->assertUnprocessable();
        $this->post($fiche.'/logo', ['logo' => $this->logo(40, 118, 95), 'accent_actif' => '1'], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.logo.couleur', '#28765F');

        $apercu = $this->getJson($fiche.'/apercu')->assertOk()->assertJsonPath('data.logo.accent_actif', true)->json('data.logo.url');
        $nom = $centre->fresh()->logo_fichier;
        $url = "/api/centres/{$centre->id}/logo/{$nom}";
        $this->get($url)->assertNotFound();
        $this->get($apercu)->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->get(explode('?', $apercu)[0])->assertForbidden();

        $this->actingAs($admin, 'sanctum')->putJson($statut, ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->getJson($public)->assertJsonPath('data.logo.url', $url)->assertJsonPath('data.logo.accent_actif', true);
        $this->get($url)->assertOk();

        $this->actingAs($responsable, 'sanctum')->postJson($fiche.'/reouvrir')->assertOk();
        $this->postJson($fiche.'/logo', ['accent_actif' => false])->assertOk()->assertJsonPath('data.logo.accent_actif', false);
        $this->getJson($public)->assertJsonPath('data.logo.accent_actif', true);
        $this->actingAs($admin, 'sanctum')->putJson($statut, ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->getJson($public)->assertJsonPath('data.logo.accent_actif', false);

        $this->actingAs($responsable, 'sanctum')->postJson($fiche.'/reouvrir')->assertOk();
        $this->post($fiche.'/logo', ['logo' => $this->logo(76, 76, 76), 'accent_actif' => '1'], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.logo.couleur', null);
        $this->get($url)->assertOk();
        $this->deleteJson($fiche.'/logo')->assertOk()->assertJsonPath('data.logo', null);
        $this->get($url)->assertOk();
        $this->actingAs($admin, 'sanctum')->putJson($statut, ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->get($url)->assertNotFound();
        $this->getJson($public)->assertJsonPath('data.logo', null);
    }

    private function logo(int $r, int $g, int $b): UploadedFile
    {
        $image = imagecreatetruecolor(60, 60);
        imagefill($image, 0, 0, imagecolorallocate($image, $r, $g, $b));
        ob_start();
        imagepng($image);

        return UploadedFile::fake()->createWithContent('logo.png', ob_get_clean());
    }
}

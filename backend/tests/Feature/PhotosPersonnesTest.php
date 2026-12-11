<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PhotosPersonnesTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $responsable;

    private Centre $centre;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->admin = User::create(['name' => 'Admin', 'email' => 'a@uca.ac.ma', 'role' => 'admin', 'is_active' => true, 'password' => 'Secret12345A']);
        $this->responsable = User::create(['name' => 'Resp', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $this->centre = Centre::forceCreate(['slug' => 'demo-photos', 'nom' => 'Centre Démo']);
        $this->centre->responsables()->attach($this->responsable);
    }

    private function valider(): void
    {
        $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/admin/centres/{$this->centre->id}/statut", ['statut' => 'valide', 'notifier' => false])->assertOk();
        $this->actingAs($this->responsable, 'sanctum');
    }

    private function chemin(?string $url): string
    {
        return 'centres/photos/'.basename((string) $url);
    }

    public function test_la_photo_d_un_chercheur_suit_la_validation_de_la_fiche(): void
    {
        $this->actingAs($this->responsable, 'sanctum');
        $membre = ['nom' => 'Idrissi', 'prenom' => 'Sara', 'etablissement' => 'FSSM', 'statut' => 'permanent', 'email' => 's.idrissi@uca.ac.ma'];

        $this->post("/api/espace/centres/{$this->centre->id}/membres", $membre + ['photo' => $this->photo(100)], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors('photo');
        $premiere = $this->post("/api/espace/centres/{$this->centre->id}/membres", $membre + ['photo' => $this->photo(400)], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.membres.0.photo_url');
        $this->assertNotNull($premiere);
        Storage::disk('public')->assertExists($this->chemin($premiere));
        $id = $this->centre->membres()->value('id');

        $this->valider();
        $this->getJson('/api/centres/demo-photos')->assertOk()->assertJsonPath('data.membres.0.photo_url', $premiere);

        // Replaced in the fiche: the published photo stays online until the next validation.
        $this->postJson("/api/espace/centres/{$this->centre->id}/reouvrir")->assertOk();
        $seconde = $this->post("/api/espace/membres/{$id}", $membre + ['photo' => $this->photo(300)], ['Accept' => 'application/json'])
            ->assertOk()->json('data.membres.0.photo_url');
        $this->assertNotSame($premiere, $seconde);
        Storage::disk('public')->assertExists($this->chemin($premiere));
        $this->getJson('/api/centres/demo-photos')->assertJsonPath('data.membres.0.photo_url', $premiere);

        $this->valider();
        $this->getJson('/api/centres/demo-photos')->assertJsonPath('data.membres.0.photo_url', $seconde);
        Storage::disk('public')->assertMissing($this->chemin($premiere));

        // Removed, then validated: the file goes.
        $this->postJson("/api/espace/centres/{$this->centre->id}/reouvrir")->assertOk();
        $this->post("/api/espace/membres/{$id}", $membre + ['supprimer_photo' => '1'], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.membres.0.photo_url', null);
        Storage::disk('public')->assertExists($this->chemin($seconde));
        $this->valider();
        $this->getJson('/api/centres/demo-photos')->assertJsonPath('data.membres.0.photo_url', null);
        Storage::disk('public')->assertMissing($this->chemin($seconde));
    }

    public function test_un_doctorant_peut_avoir_une_photo(): void
    {
        $this->actingAs($this->responsable, 'sanctum');

        $url = $this->post("/api/espace/centres/{$this->centre->id}/doctorants", ['nom' => 'Alaoui', 'prenom' => 'Mehdi', 'photo' => $this->photo(400)], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.doctorants.0.photo_url');
        Storage::disk('public')->assertExists($this->chemin($url));
        $doctorant = $this->centre->doctorants()->firstOrFail();

        // The JSON form still works and keeps the photo.
        $this->putJson("/api/espace/doctorants/{$doctorant->id}", ['nom' => 'Alaoui', 'prenom' => 'Mehdi', 'sujet_these' => 'Eau'])
            ->assertOk()->assertJsonPath('data.doctorants.0.photo_url', $url);

        $this->valider();
        $this->getJson('/api/centres/demo-photos')->assertJsonPath('data.doctorants.0.photo_url', $url);

        // A new photo sent with the multipart form.
        $this->postJson("/api/espace/centres/{$this->centre->id}/reouvrir")->assertOk();
        $nouvelle = $this->post("/api/espace/doctorants/{$doctorant->id}", ['nom' => 'Alaoui', 'prenom' => 'Mehdi', 'photo' => $this->photo(320)], ['Accept' => 'application/json'])
            ->assertOk()->json('data.doctorants.0.photo_url');
        $this->assertNotSame($url, $nouvelle);
        Storage::disk('public')->assertExists($this->chemin($url));
    }

    public function test_supprimer_une_personne_non_publiee_supprime_sa_photo(): void
    {
        $this->actingAs($this->responsable, 'sanctum');
        $url = $this->post("/api/espace/centres/{$this->centre->id}/doctorants", ['nom' => 'Alaoui', 'prenom' => 'Mehdi', 'photo' => $this->photo(400)], ['Accept' => 'application/json'])
            ->assertCreated()->json('data.doctorants.0.photo_url');

        $this->deleteJson('/api/espace/doctorants/'.$this->centre->doctorants()->value('id'))->assertOk();

        Storage::disk('public')->assertMissing($this->chemin($url));
    }

    private function photo(int $cote): UploadedFile
    {
        $image = imagecreatetruecolor($cote, $cote);
        imagefill($image, 0, 0, imagecolorallocate($image, 140, 90, 70));
        ob_start();
        imagejpeg($image);

        return UploadedFile::fake()->createWithContent('photo.jpg', ob_get_clean());
    }
}

<?php

namespace Tests\Feature;

use App\Models\Lien;
use App\Models\User;
use App\Support\LiensPrincipaux;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LiensTest extends TestCase
{
    use RefreshDatabase;

    protected function admin(): User
    {
        return User::create([
            'name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin',
            'is_active' => true, 'password' => 'Secret12345A',
        ]);
    }

    public function test_les_liens_principaux_sont_presents_et_reserves_aux_administrateurs(): void
    {
        $this->getJson('/api/admin/liens')->assertUnauthorized();

        $responsable = User::create([
            'name' => 'Resp', 'email' => 'resp@uca.ac.ma', 'role' => 'responsable',
            'is_active' => true, 'password' => 'Secret12345A',
        ]);
        $this->actingAs($responsable, 'sanctum')->getJson('/api/admin/liens')->assertForbidden();

        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/liens')
            ->assertOk()
            ->assertJsonCount(count(LiensPrincipaux::LISTE), 'data')
            ->assertJsonPath('data.0.libelle', 'Connexion')
            ->assertJsonPath('data.0.url', '/connexion')
            ->assertJsonPath('data.0.interne', true)
            ->assertJsonPath('data.0.principal', true)
            ->assertJsonPath('rubriques.0', 'Authentification')
            ->assertJsonPath('principaux_manquants', 0);
    }

    public function test_ajouter_modifier_et_supprimer_un_lien(): void
    {
        $admin = $this->admin();

        $id = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/liens', [
            'rubrique' => ' Université ', 'libelle' => 'Site de l’UCA', 'url' => ' https://www.uca.ma ',
        ])->assertCreated()->json('data.'.count(LiensPrincipaux::LISTE).'.id');

        $lien = Lien::findOrFail($id);
        $this->assertSame('Université', $lien->rubrique);
        $this->assertSame('https://www.uca.ma', $lien->url);
        $this->assertFalse($lien->estInterne());

        $this->actingAs($admin, 'sanctum')->putJson("/api/admin/liens/$id", [
            'rubrique' => 'Université', 'libelle' => 'Université Cadi Ayyad', 'url' => '/centres?q=eau', 'description' => 'Recherche',
        ])->assertOk();
        $this->assertSame('/centres?q=eau', $lien->fresh()->url);

        $this->actingAs($admin, 'sanctum')->deleteJson("/api/admin/liens/$id")->assertOk();
        $this->assertModelMissing($lien);
    }

    public function test_seules_les_pages_du_portail_et_les_adresses_web_sont_acceptees(): void
    {
        $admin = $this->admin();
        foreach (['javascript:alert(1)', '//evil.example', '/\\evil.example', 'ftp://example.com', 'example.com', 'https://', '/a b', ''] as $url) {
            $this->actingAs($admin, 'sanctum')
                ->postJson('/api/admin/liens', ['rubrique' => 'X', 'libelle' => 'X', 'url' => $url])
                ->assertStatus(422)
                ->assertJsonValidationErrors('url');
        }
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/liens', ['rubrique' => '', 'libelle' => '', 'url' => '/'])
            ->assertJsonValidationErrors(['rubrique', 'libelle']);
    }

    public function test_deplacer_un_lien_dans_sa_rubrique(): void
    {
        $admin = $this->admin();
        $libelles = fn () => Lien::where('rubrique', 'Authentification')->orderBy('position')->orderBy('id')->pluck('libelle')->all();
        $oublie = Lien::where('url', '/mot-de-passe-oublie')->firstOrFail();

        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/liens/{$oublie->id}/deplacer", ['sens' => 'haut'])->assertOk();
        $this->assertSame(['Mot de passe oublié', 'Connexion', 'Mon compte'], $libelles());

        // Already first: nothing changes.
        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/liens/{$oublie->id}/deplacer", ['sens' => 'haut'])->assertOk();
        $this->assertSame(['Mot de passe oublié', 'Connexion', 'Mon compte'], $libelles());

        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/liens/{$oublie->id}/deplacer", ['sens' => 'bas'])->assertOk();
        $this->assertSame(['Connexion', 'Mot de passe oublié', 'Mon compte'], $libelles());

        // The section stays first among the sections.
        $this->actingAs($admin, 'sanctum')->getJson('/api/admin/liens')->assertJsonPath('rubriques.0', 'Authentification');
    }

    public function test_retablir_les_liens_principaux_supprimes(): void
    {
        $admin = $this->admin();
        Lien::where('url', '/connexion')->delete();
        Lien::where('url', '/admin')->delete();

        $this->actingAs($admin, 'sanctum')->getJson('/api/admin/liens')->assertJsonPath('principaux_manquants', 2);
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/liens/principaux')
            ->assertOk()
            ->assertJsonPath('message', '2 liens principaux rétablis.')
            ->assertJsonPath('principaux_manquants', 0);
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/liens/principaux')
            ->assertJsonPath('message', 'Tous les liens principaux sont déjà présents.');
        $this->assertSame(count(LiensPrincipaux::LISTE), Lien::count());
    }
}

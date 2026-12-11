<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use App\Support\CentreSerializer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DirectionCentreTest extends TestCase
{
    use RefreshDatabase;

    private function publier(Centre $centre): void
    {
        $centre->forceFill([
            'statut' => Centre::STATUT_VALIDE,
            'est_visible' => true,
            'publie_at' => now(),
            'version_publiee' => CentreSerializer::publique($centre->fresh()),
        ])->save();
    }

    public function test_la_fiche_publique_nomme_le_coordonnateur_officiel_du_centre(): void
    {
        // As on the live site: the CRIA has its own address, found by its acronym.
        $cria = Centre::create(['slug' => 'cria', 'nom' => 'Centre IA', 'acronyme' => 'CRIA', 'accent' => 'clay']);
        $this->publier($cria);
        // An account attached to the centre is not its director.
        $compte = User::create(['name' => 'Omar Bencharef', 'email' => 'o.bencharef@uca.ac.ma', 'role' => 'responsable', 'is_active' => true]);
        $compte->centres()->attach($cria->id);

        $this->getJson('/api/centres/cria')->assertOk()
            ->assertJsonPath('data.direction', [
                ['prenom' => 'Said', 'nom' => 'Rakrak', 'etablissement' => 'Faculté des Sciences et Techniques Marrakech'],
            ]);

        // Found by its address when it has no acronym.
        $mer = Centre::create(['slug' => 'mer-et-littoral', 'nom' => 'Mer et littoral', 'accent' => 'clay']);
        $this->publier($mer);
        $this->getJson('/api/centres/mer-et-littoral')->assertOk()
            ->assertJsonPath('data.direction.0.nom', 'El Hourmi');
    }

    public function test_un_centre_absent_de_la_liste_n_affiche_pas_de_direction(): void
    {
        $autre = Centre::create(['slug' => 'nouveau-centre', 'nom' => 'Nouveau centre', 'acronyme' => 'NC', 'accent' => 'clay']);
        $this->publier($autre);

        $this->getJson('/api/centres/nouveau-centre')->assertOk()->assertJsonPath('data.direction', []);
    }
}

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

    public function test_la_mention_du_coordinateur_de_l_axe_tourisme_du_cria_est_retiree(): void
    {
        $cria = Centre::create(['slug' => 'cria', 'nom' => 'Centre IA', 'acronyme' => 'CRIA', 'accent' => 'clay']);
        $tourisme = $cria->axes()->create(['intitule' => "Axe 5 : IA pour le Tourisme, le Patrimoine et l'Attractivité Territoriale", 'ordre' => 5]);
        $sante = $cria->axes()->create(['intitule' => 'Axe 4 : IA pour la Santé', 'ordre' => 4]);
        $tourisme->coordinateurs()->create(['nom' => 'BENCHAREF', 'prenom' => 'Omar']);
        $tourisme->coordinateurs()->create(['nom' => 'Sadqi', 'prenom' => 'Yassine']);
        $sante->coordinateurs()->create(['nom' => 'Bencharef', 'prenom' => 'Omar']);
        $cria->membres()->create(['prenom' => 'Omar', 'nom' => 'BENCHAREF', 'etablissement' => 'FST', 'statut' => 'permanent']);
        $this->publier($cria);

        (require database_path('migrations/2026_12_11_000000_retirer_coordinateur_axe_tourisme_cria.php'))->up();

        $this->assertSame(['Sadqi'], $tourisme->coordinateurs()->pluck('nom')->all());
        $this->assertSame(['Bencharef'], $sante->coordinateurs()->pluck('nom')->all());

        $publiee = $this->getJson('/api/centres/cria')->assertOk()->json('data');
        $axeTourisme = collect($publiee['axes'])->firstWhere('id', $tourisme->id);
        $this->assertSame(['Sadqi'], array_column($axeTourisme['coordinateurs'], 'nom'));
        $this->assertSame(
            [['Sadqi', 'Axe 5 : IA pour le Tourisme, le Patrimoine et l\'Attractivité Territoriale'], ['Bencharef', 'Axe 4 : IA pour la Santé']],
            array_map(fn ($p) => [$p['nom'], $p['axe']], collect($publiee['gouvernance'])->sortBy('axe', descending: true)->values()->all()),
        );
        // Still a member of the centre.
        $this->assertSame(['BENCHAREF'], array_column($publiee['membres'], 'nom'));
    }
}

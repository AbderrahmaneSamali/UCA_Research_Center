<?php

namespace Tests\Feature;

use App\Models\Annonce;
use App\Models\Centre;
use App\Models\User;
use App\Notifications\AccesCompteNotification;
use Database\Seeders\CentresUcaSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CentresUcaTest extends TestCase
{
    use RefreshDatabase;

    protected function admin(): User
    {
        return User::create([
            'name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin',
            'is_active' => true, 'password' => 'Secret12345A',
        ]);
    }

    public function test_les_centres_et_leurs_responsables_sont_crees_sans_aucun_email(): void
    {
        Notification::fake();

        $this->seed(CentresUcaSeeder::class);

        Notification::assertNothingSent();
        $this->assertSame(15, Centre::count());

        $rakrak = User::where('email', 's.rakrak@uca.ac.ma')->firstOrFail();
        $this->assertSame('responsable', $rakrak->role);
        $this->assertFalse($rakrak->hasPassword());
        $this->assertNull($rakrak->invitation_sent_at);
        $this->assertSame(['intelligence-artificielle'], $rakrak->centres->pluck('slug')->all());

        // 14 accounts: the Sahara coordinator's address is not a university one.
        $this->assertSame(14, User::where('role', 'responsable')->count());
        $this->assertFalse(Centre::where('slug', 'sahara')->firstOrFail()->responsables()->exists());

        // Old-portal centres and the CRIA are published, the others are drafts.
        $publies = Centre::whereNotNull('version_publiee')->orderBy('ordre')->pluck('slug')->all();
        $this->assertSame(['eau', 'ressources-naturelles-et-developpement-durable', 'intelligence-artificielle', 'mer-et-littoral', 'd2t-m'], $publies);
        $this->assertSame('brouillon', Centre::where('slug', 'mathematiques')->value('statut'));

        $cria = Centre::where('slug', 'intelligence-artificielle')->firstOrFail();
        $this->assertSame('CRIA', $cria->acronyme);
        $this->assertCount(7, $cria->axes);
        $this->assertSame('Rakrak', $cria->membres->first()->nom);

        $d2tm = Centre::where('slug', 'd2t-m')->firstOrFail();
        $this->assertCount(4, $d2tm->axes);
        $this->assertCount(35, $d2tm->membres);
        $this->assertSame('Bougroum', $d2tm->axes->first()->coordinateurs->first()->nom);

        $this->getJson('/api/centres/intelligence-artificielle')->assertOk()
            ->assertJsonPath('data.acronyme', 'CRIA');
    }

    public function test_l_installation_charge_les_centres_dans_un_portail_vide(): void
    {
        Notification::fake();

        $this->artisan('centres:importer')->assertSuccessful();

        Notification::assertNothingSent();
        $this->assertSame(15, Centre::count());
    }

    public function test_une_mise_a_jour_ne_touche_pas_au_portail_en_service(): void
    {
        // As on the live site: the « Eau » centre was entered by hand, with no
        // coordinator attached yet (the seeder would rewrite such a fiche).
        $eau = Centre::create(['slug' => 'eau', 'nom' => 'Eau', 'acronyme' => 'CTR-EAU', 'resume' => 'Texte saisi en ligne.', 'accent' => 'clay']);
        $eau->membres()->create(['prenom' => 'Sara', 'nom' => 'Idrissi', 'etablissement' => 'FSJES', 'statut' => 'permanent']);

        $this->artisan('centres:importer')->assertSuccessful();

        $this->assertSame(1, Centre::count());
        $this->assertSame('Texte saisi en ligne.', $eau->fresh()->resume);
        $this->assertSame(['Idrissi'], $eau->membres()->pluck('nom')->all());
        $this->assertSame(0, User::count());
    }

    public function test_les_demos_disparaissent_et_une_fiche_modifiee_est_conservee(): void
    {
        Notification::fake();

        $demo = Centre::forceCreate(['slug' => 'centre-demonstration', 'nom' => 'Démo']);
        $responsableDemo = User::create(['name' => 'Démo', 'email' => 'responsable.demo@uca.ac.ma', 'role' => 'responsable', 'is_active' => true]);
        $responsableDemo->centres()->attach($demo->id);
        $ia = Centre::forceCreate([
            'slug' => 'intelligence-artificielle', 'nom' => 'Intelligence artificielle',
            'presentation_breve' => 'Exemple démo · une piste éditoriale à valider.',
        ]);
        $annonce = new Annonce(['type' => 'scientifiques', 'titre' => 'IA plus lisible', 'resume' => 'R', 'description' => 'D']);
        $annonce->slug = 'ia-plus-lisible';
        $annonce->centre()->associate($ia);
        $annonce->statut = 'publie';
        $annonce->save();

        // A centre already edited by its responsable keeps its text.
        $mer = Centre::forceCreate(['slug' => 'mer-et-littoral', 'nom' => 'Mer et littoral', 'presentation_breve' => 'Texte du responsable.']);
        $hourmi = User::create(['name' => 'Mohamed El Hourmi', 'email' => 'm.elhourmi@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);
        $hourmi->centres()->attach($mer->id);

        $this->seed(CentresUcaSeeder::class);
        $this->seed(CentresUcaSeeder::class);

        $this->assertNull(Centre::where('slug', 'centre-demonstration')->first());
        $this->assertNull(User::where('email', 'responsable.demo@uca.ac.ma')->first());
        $this->assertNull(Annonce::where('slug', 'ia-plus-lisible')->first());
        $this->assertStringContainsString('CRIA', Centre::where('slug', 'intelligence-artificielle')->value('presentation_breve'));
        $this->assertSame('Texte du responsable.', $mer->fresh()->presentation_breve);
        $this->assertTrue($hourmi->fresh()->hasPassword());
        $this->assertSame(15, Centre::count());
        Notification::assertNothingSent();
    }

    public function test_l_admin_envoie_les_identifiants_en_groupe(): void
    {
        Notification::fake();
        $admin = $this->admin();
        $this->seed(CentresUcaSeeder::class);

        $ouazzani = User::where('email', 'ouazzani@uca.ac.ma')->firstOrFail();
        $rakrak = User::where('email', 's.rakrak@uca.ac.ma')->firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users/acces', ['user_ids' => [$ouazzani->id, $rakrak->id, $admin->id]])
            ->assertOk()
            ->assertJsonPath('message', 'Identifiants envoyés à 2 personnes.')
            ->assertJsonPath('ignores', ['admin@uca.ac.ma']);

        Notification::assertSentTo($ouazzani, AccesCompteNotification::class);
        Notification::assertSentTo($rakrak, AccesCompteNotification::class);
        Notification::assertCount(2);
        $this->assertTrue($ouazzani->fresh()->hasPassword());

        // A second send never replaces the generated password.
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users/acces', ['user_ids' => [$ouazzani->id]])
            ->assertOk()
            ->assertJsonPath('envoyes', []);
        Notification::assertCount(2);
    }

    public function test_un_compte_peut_etre_cree_sans_envoyer_les_identifiants(): void
    {
        Notification::fake();
        $admin = $this->admin();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', [
                'name' => 'Amina Benali', 'email' => 'a.benali@uca.ac.ma',
                'role' => 'responsable', 'envoyer_acces' => false,
            ])
            ->assertCreated()
            ->assertJsonPath('data.etat', 'invitation_en_attente');

        Notification::assertNothingSent();
    }

    public function test_un_responsable_ne_peut_pas_envoyer_d_identifiants(): void
    {
        $responsable = User::create(['name' => 'R', 'email' => 'r@uca.ac.ma', 'role' => 'responsable', 'is_active' => true, 'password' => 'Secret12345A']);

        $this->actingAs($responsable, 'sanctum')
            ->postJson('/api/admin/users/acces', ['user_ids' => [$responsable->id]])
            ->assertForbidden();
    }
}

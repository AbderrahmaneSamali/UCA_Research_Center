<?php

namespace Tests\Feature;

use App\Models\Centre;
use App\Models\User;
use App\Notifications\AffectationCentreNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class DomaineEmailTest extends TestCase
{
    use RefreshDatabase;

    protected function admin(): User
    {
        return User::create([
            'name' => 'Admin', 'email' => 'admin@uca.ac.ma', 'role' => 'admin',
            'is_active' => true, 'password' => 'Secret12345A',
        ]);
    }

    public function test_un_compte_doit_utiliser_une_adresse_uca(): void
    {
        Notification::fake();
        $admin = $this->admin();

        foreach (['amina@gmail.com', 'amina@uca.ac.ma.evil.com', 'amina@etu.uca.ma'] as $email) {
            $this->actingAs($admin, 'sanctum')
                ->postJson('/api/admin/users', ['name' => 'Amina', 'email' => $email, 'role' => 'responsable'])
                ->assertStatus(422)
                ->assertJsonValidationErrors('email');
        }

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', ['name' => 'Amina', 'email' => 'Amina.Benali@UCA.ac.ma', 'role' => 'responsable'])
            ->assertCreated();

        $user = User::where('email', 'amina.benali@uca.ac.ma')->firstOrFail();
        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/users/'.$user->id, ['email' => 'amina@gmail.com'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_aucun_email_ne_part_hors_du_domaine(): void
    {
        config(['mail.default' => 'array']);
        $centre = Centre::forceCreate(['slug' => 'ia', 'nom' => 'Intelligence artificielle']);
        $notification = new AffectationCentreNotification(collect([$centre]));
        $envoyes = fn () => app('mail.manager')->mailer('array')->getSymfonyTransport()->messages();

        (new User(['name' => 'Externe', 'email' => 'externe@gmail.com']))->notify($notification);
        $this->assertCount(0, $envoyes());

        (new User(['name' => 'Amina', 'email' => 'amina@uca.ac.ma']))->notify($notification);
        $this->assertCount(1, $envoyes());
    }
}

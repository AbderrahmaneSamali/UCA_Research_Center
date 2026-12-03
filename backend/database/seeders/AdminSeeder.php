<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Crée (ou met à jour) le premier administrateur à partir du fichier .env :
 * ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD.
 */
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = strtolower((string) env('ADMIN_EMAIL', 'admin@uca.ac.ma'));

        $admin = User::firstOrNew(['email' => $email]);
        $admin->fill([
            'name' => env('ADMIN_NAME', 'Administrateur UCA'),
            'role' => User::ROLE_ADMIN,
            'is_active' => true,
        ]);

        if (! $admin->exists || ! $admin->hasPassword()) {
            $admin->password = (string) env('ADMIN_PASSWORD', 'ChangeMoi2026!');
            $admin->password_set_at = now();
            $admin->email_verified_at = now();
        }

        $admin->save();

        $this->command?->info("Administrateur : {$email}");
    }
}

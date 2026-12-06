<?php

namespace App\Console\Commands;

use App\Models\Centre;
use Database\Seeders\CentresUcaSeeder;
use Illuminate\Console\Command;

/**
 * Loads the University's centres and coordinators (CentresUcaSeeder), but
 * only into a portal that has no centre yet. setup.sh / setup.ps1 run it on
 * every install and update: on a portal already in service, the centres,
 * their content, the annonces and the accounts are left exactly as they are.
 */
class ImporterCentres extends Command
{
    protected $signature = 'centres:importer';

    protected $description = 'Charge les centres thématiques et leurs coordonnateurs dans un portail qui n’a encore aucun centre.';

    public function handle(): int
    {
        $existants = Centre::count();
        if ($existants > 0) {
            $this->info("Le portail compte déjà {$existants} centre(s) : rien n’est importé, les fiches, annonces et comptes en ligne restent tels quels.");

            return self::SUCCESS;
        }

        $this->call('db:seed', ['--class' => CentresUcaSeeder::class, '--force' => true]);

        return self::SUCCESS;
    }
}

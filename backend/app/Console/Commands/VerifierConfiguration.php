<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Notifications\EssaiEnvoiNotification;
use App\Support\EmailUca;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Symfony\Component\Mailer\Transport\Smtp\SmtpTransport;
use Throwable;

/**
 * Checks what a deployment needs (database, public address, mail, storage,
 * administrator) and says in plain words what to fix. setup.sh / setup.ps1
 * run it at the end; it changes nothing.
 */
class VerifierConfiguration extends Command
{
    protected $signature = 'centres:verifier
        {--email= : Envoie aussi un e-mail d’essai à cette adresse @uca.ac.ma}';

    protected $description = 'Vérifie la configuration du portail (base, adresse publique, e-mails, stockage, administrateur).';

    private const ADMIN_DEMO = 'admin.demo@uca.ac.ma';

    private int $erreurs = 0;

    private int $avertissements = 0;

    public function handle(): int
    {
        // The command object is reused when called twice in one process.
        $this->erreurs = $this->avertissements = 0;

        $this->verifierApplication();
        $this->verifierBase();
        $this->verifierAdresse();
        $this->verifierEmails();
        $this->verifierStockage();
        $this->verifierAdministrateur();

        $this->newLine();
        if ($this->erreurs > 0) {
            $this->error("  {$this->erreurs} problème(s) à corriger".($this->avertissements ? ", {$this->avertissements} avertissement(s)." : '.'));

            return self::FAILURE;
        }
        $this->info($this->avertissements
            ? "  Le portail fonctionne. {$this->avertissements} point(s) à régler avant l’ouverture au public (« ! » ci-dessus)."
            : '  Configuration prête pour la production.');

        return self::SUCCESS;
    }

    private function verifierApplication(): void
    {
        if (blank(config('app.key'))) {
            $this->ko('Clé de l’application', 'absente : UCA_APP_KEY doit être rempli (setup le génère).');
        } else {
            $this->ok('Clé de l’application', 'présente');
        }

        if (config('app.debug') && app()->isProduction()) {
            $this->ko('Mode débogage', 'activé en production : les erreurs détaillées seraient visibles des visiteurs.');
        }
    }

    private function verifierBase(): void
    {
        try {
            DB::connection()->getPdo();
        } catch (Throwable $e) {
            $this->ko('Base de données', 'inaccessible : '.$e->getMessage());

            return;
        }

        $migrator = app('migrator');
        if (! $migrator->repositoryExists()) {
            $this->ko('Base de données', 'tables absentes : lancez « php artisan migrate --force ».');

            return;
        }
        $fichiers = array_keys($migrator->getMigrationFiles(array_merge([database_path('migrations')], $migrator->paths())));
        $enAttente = array_diff($fichiers, $migrator->getRepository()->getRan());
        $enAttente === []
            ? $this->ok('Base de données', 'connectée, structure à jour')
            : $this->ko('Base de données', count($enAttente).' migration(s) en attente : lancez « php artisan migrate --force ».');
    }

    private function verifierAdresse(): void
    {
        $url = (string) config('centres.frontend_url');
        $hote = strtolower((string) parse_url($url, PHP_URL_HOST));

        if (in_array($hote, ['', 'localhost', '127.0.0.1', '::1', '[::1]'], true)) {
            $this->attention('Adresse publique', "$url : les liens des e-mails ne s’ouvrent que sur ce serveur. Indiquez UCA_PUBLIC_URL dans .env (ex. https://centres.uca.ac.ma).");
        } elseif (parse_url($url, PHP_URL_SCHEME) !== 'https') {
            $this->attention('Adresse publique', "$url n’est pas en https : les mots de passe circuleraient en clair. Activez le HTTPS (voir DEPLOIEMENT.md).");
        } else {
            $this->ok('Adresse publique', $url);
        }
    }

    private function verifierEmails(): void
    {
        $mailer = (string) config('mail.default');
        $hote = (string) config('mail.mailers.smtp.host');
        $expediteur = (string) config('mail.from.address');

        if ($mailer !== 'smtp') {
            $this->ok('E-mails', "envoyés par « $mailer »");
        } else {
            // The test inbox is checked too: a wrong port there loses every email.
            $serveur = $hote.':'.config('mail.mailers.smtp.port');
            try {
                $transport = Mail::mailer('smtp')->getSymfonyTransport();
                if ($transport instanceof SmtpTransport) {
                    $transport->start();
                    $transport->stop();
                }
                $hote === 'mail'
                    ? $this->attention('E-mails', 'aucun n’est envoyé : ils restent dans la boîte de test Mailpit. Remplissez UCA_SMTP_* dans .env.')
                    : $this->ok('E-mails', "serveur $serveur joignable, identifiants acceptés");
            } catch (Throwable $e) {
                $this->ko('E-mails', "connexion impossible à $serveur : ".trim(strtok($e->getMessage(), "\n")));
            }
        }

        if ($expediteur === '' || str_ends_with($expediteur, '@example.com')) {
            $this->attention('Expéditeur', 'UCA_MAIL_FROM n’est pas renseigné.');
        }

        $email = $this->option('email');
        if ($email === null) {
            return;
        }
        if (! EmailUca::accepte($email)) {
            $this->ko('E-mail d’essai', "$email refusé : seules les adresses @".EmailUca::domaine().' reçoivent des e-mails du portail.');

            return;
        }
        try {
            Notification::route('mail', $email)->notifyNow(new EssaiEnvoiNotification);
            $this->ok('E-mail d’essai', "envoyé à $email".($hote === 'mail' ? ' (visible dans Mailpit)' : ''));
        } catch (Throwable $e) {
            $this->ko('E-mail d’essai', 'échec : '.trim(strtok($e->getMessage(), "\n")));
        }
    }

    private function verifierStockage(): void
    {
        $dossiers = [
            storage_path('app/public'),
            storage_path('app/private/videos-centres'),
            storage_path('app/private/logos-centres'),
            storage_path('framework'),
        ];
        $bloques = array_filter($dossiers, fn (string $d) => ! is_dir($d) || ! is_writable($d));
        if ($bloques !== []) {
            $this->ko('Fichiers déposés', 'dossier(s) non inscriptible(s) : '.implode(', ', $bloques));
        } elseif (! file_exists(public_path('storage'))) {
            $this->ko('Fichiers déposés', 'lien public/storage absent : lancez « php artisan storage:link ».');
        } else {
            $this->ok('Fichiers déposés', 'dossiers inscriptibles');
        }
    }

    private function verifierAdministrateur(): void
    {
        try {
            $admins = User::where('role', User::ROLE_ADMIN)->where('is_active', true)->whereNotNull('password')->pluck('email');
        } catch (Throwable) {
            return; // Already reported by the database check.
        }

        if ($admins->isEmpty()) {
            $this->ko('Administrateur', 'aucun compte administrateur actif : relancez setup.');
        } elseif (app()->isProduction() && $admins->every(fn (string $e) => $e === self::ADMIN_DEMO)) {
            $this->attention('Administrateur', 'seul le compte de démonstration '.self::ADMIN_DEMO.' existe. Indiquez une vraie adresse dans UCA_ADMIN_EMAIL et relancez setup.');
        } elseif (app()->isProduction() && $admins->contains(self::ADMIN_DEMO)) {
            $this->attention('Administrateur', 'le compte de démonstration '.self::ADMIN_DEMO.' est encore actif. Supprimez-le dans Administration → Comptes.');
        } else {
            $this->ok('Administrateur', $admins->implode(', '));
        }
    }

    private function ok(string $sujet, string $detail): void
    {
        $this->line("  <fg=green>✓</> $sujet : $detail");
    }

    private function attention(string $sujet, string $detail): void
    {
        $this->avertissements++;
        $this->line("  <fg=yellow>!</> $sujet : $detail");
    }

    private function ko(string $sujet, string $detail): void
    {
        $this->erreurs++;
        $this->line("  <fg=red>✗</> $sujet : $detail");
    }
}

<?php

namespace App\Notifications;

use App\Models\Centre;
use App\Notifications\Messages\MessageUca;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

/**
 * Login details for a manager or an administrator: the e-mail address and the
 * password generated once for the account (see User::envoyerAcces). Sent when
 * the account is created, or later to an account that still has no password.
 */
class AccesCompteNotification extends Notification
{
    use Queueable;

    public function __construct(public string $motDePasse)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MessageUca
    {
        $centres = $notifiable->centres()->orderBy('nom')->get();
        $n = $centres->count();

        $intro = 'Votre compte sur le portail des centres thématiques de recherche de l’Université Cadi Ayyad est prêt.';
        if ($n > 0) {
            $intro .= $n === 1 ? ' Vous y gérez la fiche du centre suivant :' : ' Vous y gérez la fiche des centres suivants :';
        }

        return (new MessageUca)
            ->subject('Vos accès au portail — Centres thématiques de recherche UCA')
            ->eyebrow('Vos accès')
            ->greeting('Bonjour '.$notifiable->name.',')
            ->line($intro)
            ->encadre($n === 1 ? 'Centre de recherche' : 'Centres de recherche', $centres->map(fn (Centre $c) => AffectationCentreNotification::nomComplet($c)))
            ->identifiants([
                'Adresse e-mail' => $notifiable->email,
                'Mot de passe' => $this->motDePasse,
            ])
            ->action('Se connecter', config('centres.frontend_url').'/connexion?'.http_build_query(['email' => $notifiable->email]))
            ->line('Ce mot de passe est personnel : ne le transmettez à personne. Gardez cet e-mail, ou remplacez le mot de passe par celui de votre choix depuis votre espace, rubrique « Mon compte ».')
            ->line('En cas d’oubli, utilisez « Mot de passe oublié » sur la page de connexion pour en choisir un nouveau.')
            ->salutation('Le service de la recherche — Université Cadi Ayyad');
    }
}

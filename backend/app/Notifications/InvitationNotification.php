<?php

namespace App\Notifications;

use App\Support\Duree;
use App\Models\Centre;
use App\Notifications\Messages\MessageUca;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class InvitationNotification extends Notification
{
    use Queueable;

    public function __construct(public string $token)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MessageUca
    {
        $url = config('centres.frontend_url').config('centres.set_password_path').'?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]);

        $centres = $notifiable->centres()->orderBy('nom')->get();
        $intro = 'Un compte a été créé pour vous sur le portail des centres thématiques de recherche de l’Université Cadi Ayyad.';

        return (new MessageUca)
            ->subject('Activez votre compte — Centres thématiques de recherche UCA')
            ->eyebrow('Invitation')
            ->greeting('Bonjour '.$notifiable->name.',')
            ->line($centres->isEmpty()
                ? $intro
                : $intro.' Vous y gérez la fiche '.($centres->count() === 1 ? 'du centre suivant :' : 'des centres suivants :'))
            ->encadre(
                $centres->count() === 1 ? 'Centre de recherche' : 'Centres de recherche',
                $centres->map(fn (Centre $c) => AffectationCentreNotification::nomComplet($c)),
            )
            ->line('Pour activer votre compte, choisissez votre mot de passe.')
            ->action('Créer mon mot de passe', $url)
            ->line('Ce lien est valable '.Duree::lisible((int) config('auth.passwords.invitations.expire')).'. Passé ce délai, demandez à l’administration du portail de vous renvoyer une invitation.')
            ->salutation('Le service de la recherche — Université Cadi Ayyad');
    }
}

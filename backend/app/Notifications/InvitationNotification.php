<?php

namespace App\Notifications;

use App\Support\Duree;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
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

    public function toMail(object $notifiable): MailMessage
    {
        $url = config('centres.frontend_url').config('centres.set_password_path').'?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]);

        $centres = $notifiable->centres()->pluck('nom')->implode(', ');

        $mail = (new MailMessage)
            ->subject('Votre compte sur le portail des centres thématiques — UCA')
            ->greeting('Bonjour '.$notifiable->name.',')
            ->line('Un compte a été créé pour vous sur le portail des centres thématiques de l’Université Cadi Ayyad.');

        if ($centres !== '') {
            $mail->line('Vous êtes responsable de : '.$centres.'.');
        }

        return $mail
            ->line('Pour activer votre compte, choisissez votre mot de passe :')
            ->action('Créer mon mot de passe', $url)
            ->line('Ce lien est valable '.Duree::lisible((int) config('auth.passwords.invitations.expire')).'. Passé ce délai, demandez à l’administration du portail de vous renvoyer une invitation.')
            ->salutation('Le service de la recherche — Université Cadi Ayyad');
    }
}

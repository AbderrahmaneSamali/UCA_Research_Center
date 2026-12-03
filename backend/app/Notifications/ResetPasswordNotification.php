<?php

namespace App\Notifications;

use App\Support\Duree;
use Illuminate\Bus\Queueable;
use App\Notifications\Messages\MessageUca;
use Illuminate\Notifications\Notification;

class ResetPasswordNotification extends Notification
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
        $url = config('centres.frontend_url').config('centres.reset_password_path').'?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]);

        return (new MessageUca)
            ->subject('Réinitialisation de votre mot de passe — Centres thématiques de recherche UCA')
            ->eyebrow('Mot de passe')
            ->greeting('Bonjour '.$notifiable->name.',')
            ->line('Vous avez demandé à réinitialiser votre mot de passe.')
            ->action('Choisir un nouveau mot de passe', $url)
            ->line('Ce lien est valable '.Duree::lisible((int) config('auth.passwords.users.expire')).'. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.')
            ->salutation('Le service de la recherche — Université Cadi Ayyad');
    }
}

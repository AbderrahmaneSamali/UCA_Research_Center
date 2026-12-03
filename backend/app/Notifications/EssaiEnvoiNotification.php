<?php

namespace App\Notifications;

use App\Notifications\Messages\MessageUca;
use Illuminate\Notifications\Notification;

/** Sent by « php artisan centres:verifier --email=… » to prove that mail goes out. */
class EssaiEnvoiNotification extends Notification
{
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MessageUca
    {
        return (new MessageUca)
            ->subject('Essai d’envoi — Centres thématiques de recherche')
            ->eyebrow('Essai d’envoi')
            ->greeting('Bonjour,')
            ->line('Ce message confirme que le portail des centres thématiques de recherche peut envoyer des e-mails.')
            ->line('Il a été demandé depuis le serveur, lors de la vérification de la configuration. Vous n’avez rien à faire.')
            ->action('Ouvrir le portail', config('centres.frontend_url'));
    }
}

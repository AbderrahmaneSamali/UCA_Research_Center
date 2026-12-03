<?php

namespace App\Notifications;

use App\Models\Centre;
use Illuminate\Bus\Queueable;
use App\Notifications\Messages\MessageUca;
use Illuminate\Notifications\Notification;

class CentreSoumisNotification extends Notification
{
    use Queueable;

    public function __construct(public Centre $centre)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MessageUca
    {
        return (new MessageUca)
            ->subject('Fiche à valider : '.$this->centre->nom)
            ->eyebrow('Validation')
            ->greeting('Bonjour '.$notifiable->name.',')
            ->line('La fiche du centre « '.$this->centre->nom.' » vient d’être soumise pour validation.')
            ->action('Relire la fiche', config('centres.frontend_url').'/admin/centres/'.$this->centre->id)
            ->salutation('Portail des centres thématiques — UCA');
    }
}

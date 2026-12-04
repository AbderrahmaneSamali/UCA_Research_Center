<?php

namespace App\Notifications;

use App\Models\Annonce;
use App\Notifications\Messages\MessageUca;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

/** Tells the administrators that an annonce waits for their validation. */
class AnnonceSoumiseNotification extends Notification
{
    use Queueable;

    public function __construct(public Annonce $annonce)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MessageUca
    {
        $centre = $this->annonce->centre;

        return (new MessageUca)
            ->subject('Annonce à valider : '.$this->annonce->titre)
            ->eyebrow('Validation')
            ->greeting('Bonjour '.$notifiable->name.',')
            ->line('Le centre « '.($centre?->nom ?? '—').' » demande la publication d’une annonce sur le site.')
            ->encadre('Annonce', [$this->annonce->titre])
            ->line('Elle n’apparaîtra dans les actualités qu’une fois validée.')
            ->action('Relire l’annonce', config('centres.frontend_url').'/admin/annonces')
            ->salutation('Portail des centres thématiques — UCA');
    }
}

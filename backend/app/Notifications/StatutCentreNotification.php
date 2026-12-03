<?php

namespace App\Notifications;

use App\Models\Centre;
use Illuminate\Bus\Queueable;
use App\Notifications\Messages\MessageUca;
use Illuminate\Notifications\Notification;

class StatutCentreNotification extends Notification
{
    use Queueable;

    public function __construct(public Centre $centre, public ?string $commentaire = null)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MessageUca
    {
        $mail = (new MessageUca)->greeting('Bonjour '.$notifiable->name.',');

        if ($this->centre->statut === Centre::STATUT_VALIDE) {
            $mail->subject('Fiche validée : '.$this->centre->nom)
                ->eyebrow('Fiche publiée')
                ->line('La fiche du centre « '.$this->centre->nom.' » a été validée. Elle est maintenant publiée sur le site.');
        } else {
            $mail->subject('Modifications demandées : '.$this->centre->nom)
                ->eyebrow('Modifications demandées')
                ->line('L’administration demande des modifications sur la fiche du centre « '.$this->centre->nom.' ».');
        }

        if ($this->commentaire) {
            $mail->encadre('Commentaire de l’administration', [$this->commentaire]);
        }

        return $mail
            ->action('Ouvrir mon espace', config('centres.frontend_url').'/espace-centre/'.$this->centre->id)
            ->salutation('Le service de la recherche — Université Cadi Ayyad');
    }
}

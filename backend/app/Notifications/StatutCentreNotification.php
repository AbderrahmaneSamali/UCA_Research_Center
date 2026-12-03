<?php

namespace App\Notifications;

use App\Models\Centre;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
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

    public function toMail(object $notifiable): MailMessage
    {
        $mail = (new MailMessage)->greeting('Bonjour '.$notifiable->name.',');

        if ($this->centre->statut === Centre::STATUT_VALIDE) {
            $mail->subject('Fiche validée : '.$this->centre->nom)
                ->line('La fiche du centre « '.$this->centre->nom.' » a été validée. Elle est maintenant publiée sur le site.');
        } else {
            $mail->subject('Modifications demandées : '.$this->centre->nom)
                ->line('L’administration demande des modifications sur la fiche du centre « '.$this->centre->nom.' ».');
        }

        if ($this->commentaire) {
            $mail->line('Commentaire : '.$this->commentaire);
        }

        return $mail
            ->action('Ouvrir mon espace', config('centres.frontend_url').'/espace-centre/'.$this->centre->id)
            ->salutation('Le service de la recherche — Université Cadi Ayyad');
    }
}

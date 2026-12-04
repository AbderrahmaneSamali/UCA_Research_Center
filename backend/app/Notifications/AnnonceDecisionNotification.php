<?php

namespace App\Notifications;

use App\Models\Annonce;
use App\Notifications\Messages\MessageUca;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

/** Tells the author of an annonce whether it was validated or refused. */
class AnnonceDecisionNotification extends Notification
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
        $mail = (new MessageUca)->greeting('Bonjour '.$notifiable->name.',');
        $titre = $this->annonce->titre;

        if ($this->annonce->statut === Annonce::STATUT_PUBLIE) {
            $mail->subject('Annonce publiée : '.$titre)
                ->eyebrow('Annonce publiée')
                ->line('Votre annonce « '.$titre.' » a été validée. Elle est maintenant publiée dans les actualités du site.')
                ->action('Voir l’annonce', config('centres.frontend_url').'/actualites?annonce='.$this->annonce->slug);
        } else {
            $mail->subject('Annonce non publiée : '.$titre)
                ->eyebrow('Annonce non publiée')
                ->line('L’administration n’a pas validé votre annonce « '.$titre.' ». Vous pouvez la modifier puis l’envoyer de nouveau.');
            if ($this->annonce->motif_refus) {
                $mail->encadre('Motif', [$this->annonce->motif_refus]);
            }
            $mail->action('Ouvrir mon espace', config('centres.frontend_url').'/espace-centre/'.$this->annonce->centre_id);
        }

        return $mail->salutation('Le service de la recherche — Université Cadi Ayyad');
    }
}

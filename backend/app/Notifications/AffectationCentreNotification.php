<?php

namespace App\Notifications;

use App\Models\Centre;
use App\Notifications\Messages\MessageUca;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;

/**
 * Sent to an active manager when the administration gives them one or more
 * centres. A manager whose account is not yet activated gets the invitation
 * instead, which lists their centres (see User::notifierAffectation).
 */
class AffectationCentreNotification extends Notification
{
    use Queueable;

    /** @param  Collection<int, Centre>  $centres  The centres just assigned. */
    public function __construct(public Collection $centres)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MessageUca
    {
        $n = $this->centres->count();
        $premier = $this->centres->first();
        $espace = config('centres.frontend_url').'/espace-centre'.($n === 1 ? '/'.$premier->id : '');

        return (new MessageUca)
            // Names often start with « Centre », so the subject never says « du centre X ».
            ->subject($n === 1
                ? 'Nouveau centre à gérer : '.self::nomCourt($premier).' — UCA'
                : $n.' nouveaux centres à gérer — UCA')
            ->eyebrow($n === 1 ? 'Nouveau centre' : 'Nouveaux centres')
            ->greeting('Bonjour '.$notifiable->name.',')
            ->line($n === 1
                ? 'L’administration du portail vous a confié la fiche du centre suivant :'
                : 'L’administration du portail vous a confié la fiche des centres suivants :')
            ->encadre($n === 1 ? 'Centre de recherche' : 'Centres de recherche', $this->centres->map(fn (Centre $c) => self::nomComplet($c)))
            ->line('Depuis votre espace, vous complétez la fiche (présentation, axes de recherche, chercheurs, doctorants, partenariats), vous publiez les annonces du centre et vous soumettez la fiche à la validation de l’administration avant sa publication.')
            ->action('Ouvrir mon espace', $espace)
            ->line('Connectez-vous avec votre adresse e-mail '.$notifiable->email.'. Si vous avez oublié votre mot de passe, utilisez « Mot de passe oublié » sur la page de connexion.')
            ->salutation('Le service de la recherche — Université Cadi Ayyad');
    }

    public static function nomCourt(Centre $centre): string
    {
        return trim((string) $centre->acronyme) ?: $centre->nom;
    }

    /** « D2T-M — Défis contemporains… », or the name alone when it already holds the acronym. */
    public static function nomComplet(Centre $centre): string
    {
        $acronyme = trim((string) $centre->acronyme);

        return $acronyme !== '' && ! str_contains($centre->nom, $acronyme)
            ? $acronyme.' — '.$centre->nom
            : $centre->nom;
    }
}

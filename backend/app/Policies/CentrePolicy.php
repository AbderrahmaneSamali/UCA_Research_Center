<?php

namespace App\Policies;

use App\Models\Centre;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class CentrePolicy
{
    /** L'admin a tous les droits. */
    public function before(User $user, string $ability): ?bool
    {
        if (! $user->is_active) {
            return false;
        }

        return $user->isAdmin() ? true : null;
    }

    /** Voir les données complètes (espace de gestion). */
    public function view(User $user, Centre $centre): bool
    {
        return $user->gereCentre($centre);
    }

    /** Modifier les sections de la fiche (bloqué pendant la relecture et après validation). */
    public function updateContent(User $user, Centre $centre): Response
    {
        if (! $user->gereCentre($centre)) {
            return Response::deny('Vous ne gérez pas ce centre.');
        }

        if (! $centre->estModifiableParResponsable()) {
            return Response::deny('La fiche est '.($centre->statut === Centre::STATUT_SOUMIS
                ? 'soumise à validation' : 'validée').'. Cliquez sur « Modifier ma fiche » pour la rouvrir.');
        }

        return Response::allow();
    }

    /** Soumettre la fiche ou la rouvrir. */
    public function workflow(User $user, Centre $centre): bool
    {
        return $user->gereCentre($centre);
    }

    /** Rédiger et gérer les annonces du centre (leur publication passe par la validation de l'admin). */
    public function manageAnnonces(User $user, Centre $centre): bool
    {
        return $user->gereCentre($centre);
    }
}

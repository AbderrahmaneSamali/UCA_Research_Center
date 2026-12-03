<?php

namespace App\Support;

/**
 * Durées lisibles pour les e-mails : les délais de validité des liens
 * viennent de la configuration et peuvent changer, le texte suit.
 */
final class Duree
{
    public static function lisible(int $minutes): string
    {
        $minutes = max(1, $minutes);

        if ($minutes < 120) {
            return $minutes.' '.($minutes > 1 ? 'minutes' : 'minute');
        }

        $heures = intdiv($minutes, 60);
        if ($heures < 48 || $heures % 24 !== 0) {
            return $heures.' heures';
        }

        $jours = intdiv($heures, 24);

        return $jours.' jours';
    }
}

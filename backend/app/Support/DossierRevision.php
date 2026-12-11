<?php

namespace App\Support;

use App\Models\Centre;

class DossierRevision
{
    private const CHAMPS = [
        'general' => ['descripteur', 'resume', 'image_alt', 'image_path', 'mots_cles',
            'video_intro_fichier', 'video_intro_transcription', 'logo_fichier', 'logo_couleur', 'logo_accent_actif', 'portrait_fichier'],
        'presentation' => ['nom', 'presentation_breve', 'domaine_scientifique', 'ambition_scientifique', 'valeur_ajoutee', 'contribution_universite_territoire'],
        'projet' => ['projet_federateur'],
        'competences' => ['domaines_expertise', 'competences_scientifiques', 'savoir_faire', 'services_prestations'],
        'rapport' => ['rapport_titre', 'rapport_description', 'rapport_fichier_path'],
    ];

    public static function sections(Centre $centre): array
    {
        $revisions = [];
        foreach (self::CHAMPS as $section => $champs) {
            $revisions[$section] = self::empreinte($centre->only($champs));
        }
        $revisions['partenariats'] = self::empreinte(
            $centre->partenariats->map->only(['type', 'contenu'])->all()
        );

        return $revisions;
    }

    public static function soumission(Centre $centre, array $projection): string
    {
        return self::empreinte([$centre->statut, $centre->est_visible, $projection]);
    }

    private static function empreinte(array $data): string
    {
        return hash('sha256', json_encode($data, JSON_THROW_ON_ERROR));
    }
}

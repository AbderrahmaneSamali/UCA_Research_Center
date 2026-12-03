<?php

namespace App\Http\Controllers;

use App\Models\Centre;
use App\Support\MediaCentre;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class CentreMediaController extends Controller
{
    public function publique(Centre $centre, MediaCentre $media, string $fichier): BinaryFileResponse
    {
        abort_unless($centre->est_visible && $media->fichierPublie($centre->version_publiee) === $fichier, 404);

        return $media->lire($centre, $fichier);
    }

    public function apercu(Centre $centre, MediaCentre $media, string $fichier): BinaryFileResponse
    {
        abort_unless($media->fichierCourant($centre) === $fichier, 404);

        return $media->lire($centre, $fichier, apercu: true);
    }
}

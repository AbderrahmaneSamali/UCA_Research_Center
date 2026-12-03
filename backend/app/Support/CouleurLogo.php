<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

class CouleurLogo
{
    public static function extraire(UploadedFile $fichier): ?string
    {
        $image = @imagecreatefromstring($fichier->get());
        if ($image === false) {
            throw ValidationException::withMessages(['logo' => 'Impossible de lire cette image.']);
        }
        $pixels = imagescale($image, 48, 48);
        if ($pixels === false) {
            throw ValidationException::withMessages(['logo' => 'Impossible de lire cette image.']);
        }

        $groupes = [];
        for ($y = 0; $y < 48; $y++) {
            for ($x = 0; $x < 48; $x++) {
                $pixel = imagecolorsforindex($pixels, imagecolorat($pixels, $x, $y));
                ['red' => $r, 'green' => $g, 'blue' => $b, 'alpha' => $alpha] = $pixel;
                $maximum = max($r, $g, $b);
                $chroma = $maximum - min($r, $g, $b);
                if ($alpha > 80 || $maximum < 42 || $chroma < 35) {
                    continue;
                }

                $cle = ($r >> 5).':'.($g >> 5).':'.($b >> 5);
                $poids = (127 - $alpha) * $chroma;
                $groupe = $groupes[$cle] ?? [0, 0, 0, 0, 0];
                $groupes[$cle] = [$groupe[0] + 1, $groupe[1] + $poids,
                    $groupe[2] + $r * $poids, $groupe[3] + $g * $poids, $groupe[4] + $b * $poids];
            }
        }

        $dominant = null;
        foreach ($groupes as $groupe) {
            if ($groupe[0] >= 8 && ($dominant === null || $groupe[1] > $dominant[1])) {
                $dominant = $groupe;
            }
        }
        if ($dominant === null) {
            return null;
        }

        [, $poids, $r, $g, $b] = $dominant;

        return sprintf('#%02X%02X%02X', round($r / $poids), round($g / $poids), round($b / $poids));
    }
}

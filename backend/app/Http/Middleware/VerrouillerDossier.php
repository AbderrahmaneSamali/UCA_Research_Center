<?php

namespace App\Http\Middleware;

use App\Models\Centre;
use App\Support\CentreSerializer;
use App\Support\DossierRevision;
use Closure;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class VerrouillerDossier
{
    public function handle(Request $request, Closure $next, ?string $section = null): Response
    {
        return DB::transaction(function () use ($request, $next, $section) {
            $route = $request->route();
            $parametre = $route->parameterNames()[0];
            $modele = $route->parameter($parametre);
            $centre = Centre::query()->lockForUpdate()->findOrFail(
                $modele instanceof Centre ? $modele->id : $modele->centre_id
            );

            if ($modele instanceof Centre) {
                $route->setParameter($parametre, $centre);
            } else {
                $modele->refresh()->setRelation('centre', $centre);
            }

            $attendue = $request->header('If-Match');
            if ($section !== null && $attendue !== null) {
                Gate::authorize($section === 'soumission' ? 'workflow' : 'updateContent', $centre);
                $actuelle = $section === 'soumission'
                    ? DossierRevision::soumission($centre, CentreSerializer::publique($centre))
                    : DossierRevision::sections($centre)[$section];

                if (! hash_equals($actuelle, trim($attendue, '"'))) {
                    return response()->json([
                        'message' => $section === 'soumission'
                            ? 'La fiche a changé. Ouvrez le nouvel aperçu avant de soumettre.'
                            : 'Cette section a été modifiée depuis son ouverture. Votre saisie est conservée.',
                        'revision' => $actuelle,
                    ], 409);
                }
            }

            $response = $next($request);
            if ($response->getStatusCode() >= 400) {
                throw new HttpResponseException($response);
            }

            return $response;
        });
    }
}

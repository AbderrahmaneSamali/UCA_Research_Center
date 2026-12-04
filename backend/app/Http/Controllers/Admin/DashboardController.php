<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Annonce;
use App\Models\Centre;
use App\Models\Doctorant;
use App\Models\Membre;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $parStatut = Centre::selectRaw('statut, count(*) as total')->groupBy('statut')->pluck('total', 'statut');

        return response()->json([
            'centres' => [
                'total' => Centre::count(),
                'publies' => Centre::publies()->count(),
                'par_statut' => collect(Centre::STATUTS)->mapWithKeys(fn ($s) => [$s => (int) ($parStatut[$s] ?? 0)]),
            ],
            'comptes' => [
                'admins' => User::where('role', 'admin')->count(),
                // Everyone who manages at least one centre, administrators included.
                'responsables' => User::whereHas('centres')->count(),
                'invitations_en_attente' => User::whereNull('password')->where('is_active', true)->count(),
            ],
            'annonces' => [
                'publiees' => Annonce::visibles()->count(),
                'brouillons' => Annonce::where('statut', 'brouillon')->count(),
                'en_attente' => Annonce::where('statut', Annonce::STATUT_EN_ATTENTE)->count(),
            ],
            'chercheurs' => Membre::count(),
            'doctorants' => Doctorant::count(),
            'a_valider' => Centre::where('statut', Centre::STATUT_SOUMIS)
                ->orderBy('soumis_at')->get(['id', 'nom', 'acronyme', 'soumis_at']),
        ]);
    }
}

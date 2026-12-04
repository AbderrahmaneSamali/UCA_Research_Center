<?php

namespace Database\Seeders;

use App\Models\Annonce;
use App\Models\Centre;
use App\Models\User;
use App\Support\CentreSerializer;
use App\Support\EmailUca;
use App\Support\Fichiers;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Les centres thématiques de recherche de l'Université Cadi Ayyad et leurs
 * coordonnateurs (data/centres-uca.json) :
 *
 * - chaque coordonnateur reçoit un compte responsable SANS mot de passe et
 *   SANS e-mail : l'administration envoie les identifiants plus tard, depuis
 *   Administration → Comptes, un par un ou en groupe ;
 * - les fiches de l'ancien portail (Eau, RN2D, Mer et littoral, D2T-M) et
 *   celle du CRIA (projet scientifique 2026-2030) sont remplies et publiées ;
 *   les autres centres sont créés en brouillon, à compléter par leur
 *   responsable ;
 * - les centres, annonces et comptes de démonstration sont supprimés.
 *
 * Le seeder peut être relancé : il ne remplace jamais une fiche qu'un
 * responsable a pu modifier, ni le mot de passe d'un compte existant.
 *
 *   php artisan db:seed --class=CentresUcaSeeder --force
 */
class CentresUcaSeeder extends Seeder
{
    /** Centres de démonstration, supprimés avec leurs fichiers. */
    private const CENTRES_DEMO = ['observatoire-des-oasis-et-de-leau-demo', 'centre-demonstration'];

    /** Annonces de démonstration des anciennes données. */
    private const ANNONCES_DEMO = [
        'donnees-et-terrain', 'ia-plus-lisible', 'territoires-en-transition',
        'cartographier-les-tours-deau-seminaire-fictif',
    ];

    private const COMPTES_DEMO = ['responsable.demo@uca.ac.ma'];

    /** @var list<string> */
    public array $sansCompte = [];

    public function run(): void
    {
        $json = json_decode(file_get_contents(__DIR__.'/data/centres-uca.json'), true, flags: JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($json) {
            $this->supprimerDemos();
            foreach ($json['centres'] as $donnees) {
                $this->importer($donnees);
            }
        });

        $this->command?->info(count($json['centres']).' centres thématiques à jour. Aucun e-mail envoyé.');
        foreach ($this->sansCompte as $ligne) {
            $this->command?->warn($ligne);
        }
    }

    private function supprimerDemos(): void
    {
        Centre::whereIn('slug', self::CENTRES_DEMO)->get()->each->supprimerAvecFichiers();

        Annonce::whereIn('slug', self::ANNONCES_DEMO)->get()->each(function (Annonce $annonce) {
            Fichiers::supprimer($annonce->photo_path);
            $annonce->delete();
        });

        User::whereIn('email', self::COMPTES_DEMO)->where('role', User::ROLE_RESPONSABLE)->get()
            ->each(function (User $user) {
                $user->tokens()->delete();
                $user->centres()->detach();
                $user->delete();
            });
    }

    /** @param array<string, mixed> $d */
    private function importer(array $d): void
    {
        $centre = Centre::where('slug', $d['slug'])->first();
        $nouveau = $centre === null;

        if ($nouveau) {
            $centre = new Centre([
                'nom' => $d['nom'],
                'acronyme' => $d['acronyme'],
                'accent' => 'clay',
                'est_visible' => true,
                'ordre' => $d['ordre'],
            ]);
            $centre->slug = $d['slug'];
            $centre->statut = Centre::STATUT_BROUILLON;
            $centre->save();
        }

        if ($d['contenu'] !== null && ($nouveau || $this->remplacable($centre))) {
            $this->remplir($centre, $d);
        }

        $this->rattacherResponsable($centre, $d['responsable']);
    }

    /**
     * Une fiche existante n'est remplacée que si personne n'a pu la modifier
     * (aucun responsable) ou si elle contient encore le texte de démonstration.
     */
    private function remplacable(Centre $centre): bool
    {
        if (! $centre->responsables()->exists()) {
            return true;
        }

        $texte = Str::lower(implode(' ', array_filter([
            $centre->descripteur, $centre->resume, $centre->presentation_breve,
            $centre->domaine_scientifique, $centre->ambition_scientifique, $centre->projet_federateur,
        ])));

        return Str::contains($texte, ['exemple démo', 'démonstration', 'piste éditoriale']);
    }

    /** @param array<string, mixed> $d */
    private function remplir(Centre $centre, array $d): void
    {
        $c = $d['contenu'];

        $centre->axes()->get()->each->delete();
        $centre->doctorants()->delete();
        $centre->membres()->get()->each(function ($membre) {
            Fichiers::supprimer($membre->cv_path);
            $membre->delete();
        });
        $centre->partenariats()->delete();

        $champs = [
            'descripteur', 'resume', 'mots_cles', 'image_path', 'image_alt',
            'presentation_breve', 'domaine_scientifique', 'ambition_scientifique', 'valeur_ajoutee',
            'contribution_universite_territoire', 'projet_federateur',
            'domaines_expertise', 'competences_scientifiques', 'savoir_faire', 'services_prestations',
            'rapport_titre', 'rapport_description',
        ];
        $valeurs = ['nom' => $d['nom'], 'acronyme' => $d['acronyme'], 'ordre' => $d['ordre'], 'est_visible' => true];
        foreach ($champs as $champ) {
            $valeurs[$champ] = $c[$champ] ?? ($champ === 'mots_cles' ? [] : null);
        }
        $centre->fill($valeurs)->save();

        foreach ($c['axes'] as $i => $a) {
            $axe = $centre->axes()->create([
                'intitule' => $a['intitule'],
                'objectifs' => $a['objectifs'],
                'problematiques' => $a['problematiques'],
                'ordre' => $i,
            ]);
            foreach ($a['coordinateurs'] as $k => $p) {
                $axe->coordinateurs()->create([
                    'prenom' => $p['prenom'],
                    'nom' => $p['nom'],
                    'grade' => $p['grade'],
                    'etablissement' => $p['etablissement'],
                    'expertise' => $p['expertise'] !== null ? Str::limit($p['expertise'], 250) : null,
                    'ordre' => $k,
                ]);
            }
        }

        foreach ($c['membres'] as $m) {
            $centre->membres()->create([
                'prenom' => $m['prenom'],
                'nom' => $m['nom'],
                'etablissement' => $m['etablissement'],
                'laboratoire' => $m['laboratoire'],
                'statut' => $m['statut'],
                'email' => $m['email'] ?? null,
                'open_research_url' => $m['open_research_url'],
            ]);
        }

        foreach ($c['partenariats'] as $k => $p) {
            $centre->partenariats()->create(['type' => $p['type'], 'contenu' => $p['contenu'], 'ordre' => $k]);
        }

        // Ces fiches étaient publiques sur l'ancien portail, ou viennent du
        // projet scientifique approuvé du centre : elles sont publiées.
        $centre->forceFill([
            'statut' => Centre::STATUT_VALIDE,
            'valide_at' => now(),
            'publie_at' => $centre->publie_at ?? now(),
        ])->save();
        $centre->forceFill(['version_publiee' => CentreSerializer::publique($centre->fresh())])->save();
    }

    /** @param array{prenom: string, nom: string, email: string} $r */
    private function rattacherResponsable(Centre $centre, array $r): void
    {
        $email = Str::lower(trim($r['email']));
        if (! EmailUca::accepte($email)) {
            $this->sansCompte[] = "« {$centre->nom} » : pas de compte pour {$r['prenom']} {$r['nom']} ({$email}), "
                .'le portail n’accepte que les adresses de l’Université. Ajoutez le responsable depuis Administration → Comptes.';

            return;
        }

        $user = User::firstOrNew(['email' => $email]);
        if (! $user->exists) {
            // Pas de mot de passe, pas d'e-mail : le compte attend que
            // l'administration lui envoie ses identifiants.
            $user->fill([
                'name' => $r['prenom'].' '.$r['nom'],
                'role' => User::ROLE_RESPONSABLE,
                'is_active' => true,
            ])->save();
        }

        $user->centres()->syncWithoutDetaching([$centre->id]);
    }
}

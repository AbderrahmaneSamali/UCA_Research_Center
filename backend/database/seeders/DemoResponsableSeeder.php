<?php

namespace Database\Seeders;

use App\Models\Annonce;
use App\Models\Centre;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Compte de démonstration pour essayer l'espace responsable en local :
 * un responsable et un centre fictif en brouillon, rempli de données
 * factices (textes mis en forme, axes, chercheurs, doctorants, annonces).
 *
 * Il n'est PAS appelé par DatabaseSeeder : il ne s'installe jamais en
 * production. À lancer à la main :
 *
 *   php artisan db:seed --class=DemoResponsableSeeder
 *
 * Connexion : responsable.demo@uca.ac.ma, mot de passe DEMO_RESPONSABLE_PASSWORD
 * du .env, ou à défaut « Demo-Responsable-2026 ». Relancer le seeder remet
 * le centre de démonstration à zéro.
 */
class DemoResponsableSeeder extends Seeder
{
    public const EMAIL = 'responsable.demo@uca.ac.ma';

    public const SLUG = 'centre-demonstration';

    public function run(): void
    {
        DB::transaction(function () {
            $user = User::firstOrNew(['email' => self::EMAIL]);
            $user->fill([
                'name' => 'Responsable Démo',
                'telephone' => '0600000000',
                'role' => User::ROLE_RESPONSABLE,
                'is_active' => true,
            ]);
            $user->password = (string) env('DEMO_RESPONSABLE_PASSWORD', 'Demo-Responsable-2026');
            $user->password_set_at = now();
            $user->email_verified_at = now();
            $user->save();

            Centre::where('slug', self::SLUG)->get()->each->delete();

            $centre = new Centre([
                'nom' => 'Centre de démonstration — Eau, climat et territoires',
                'acronyme' => 'DÉMO',
                'descripteur' => 'Données fictives pour essayer l’espace responsable',
                'resume' => 'Un centre imaginaire qui étudie la ressource en eau et l’adaptation au climat dans la région de Marrakech-Safi.',
                'accent' => 'sand',
                'mots_cles' => ['Eau', 'Climat', 'Territoires', 'Données ouvertes'],
                'presentation_breve' => <<<'MD'
Le **Centre de démonstration** réunit des équipes de sciences de la Terre, d’agronomie et de sciences sociales autour d’une question simple : _comment partager une eau qui se raréfie ?_

Il sert de terrain d’essai pour l’espace responsable : tous les textes ci-dessous sont **fictifs**.
MD,
                'domaine_scientifique' => <<<'MD'
## Trois domaines qui se croisent

- **Hydrologie** des bassins versants du Haouz et du Tensift
- **Agronomie** : irrigation localisée, cultures sobres en eau
- **Sciences sociales** : gouvernance des ressources et usages

> L’eau ne connaît pas les frontières entre disciplines.
MD,
                'ambition_scientifique' => <<<'MD'
Construire en cinq ans un **observatoire régional de l’eau** ouvert aux chercheurs, aux collectivités et aux agriculteurs.

### Étapes prévues

1. Recenser les données existantes
2. Installer des capteurs sur trois sites pilotes
3. Publier un tableau de bord public
MD,
                'valeur_ajoutee' => 'Le centre relie des laboratoires qui travaillaient séparément et ouvre leurs données. Voir par exemple [le portail de l’université](https://www.uca.ma).',
                'contribution_universite_territoire' => <<<'MD'
- Formation de doctorants sur des sujets appliqués
- Appui technique aux communes rurales
- Ateliers publics deux fois par an
MD,
                'projet_federateur' => 'Le projet **« Une goutte, trois regards »** rassemble hydrologues, agronomes et sociologues autour de trois sites pilotes du Haouz. Chaque équipe mesure, modélise et interroge les usages de l’eau sur les mêmes parcelles, puis les résultats sont croisés lors d’un séminaire commun chaque semestre.',
                'domaines_expertise' => "Hydrologie\nAgronomie\nSociologie de l’environnement",
                'competences_scientifiques' => "Modélisation hydrologique\nTélédétection\nEnquêtes de terrain",
                'savoir_faire' => "Installation de capteurs\nAnalyse de données spatiales",
                'services_prestations' => "Expertise pour les collectivités\nFormations courtes",
                'rapport_titre' => 'Rapport d’activité 2025–2026 (fictif)',
                'rapport_description' => 'Le rapport présente les **premiers résultats** des sites pilotes, la liste des publications et les perspectives pour 2027.',
                'est_visible' => true,
                'ordre' => 99,
            ]);
            $centre->slug = self::SLUG;
            $centre->statut = Centre::STATUT_BROUILLON;
            $centre->save();
            $centre->responsables()->sync([$user->id]);

            $axes = [
                ['Ressources en eau et changement climatique', "Mesurer l’évolution des nappes\nModéliser les débits futurs", 'Comment les nappes du Haouz réagissent-elles à des sécheresses répétées ?'],
                ['Agriculture sobre en eau', "Comparer les techniques d’irrigation\nAccompagner les exploitations", 'Quelles cultures maintenir avec moitié moins d’eau ?'],
                ['Gouvernance et usages', "Comprendre les arbitrages locaux\nAssocier les usagers", 'Qui décide du partage de l’eau, et selon quelles règles ?'],
            ];
            foreach ($axes as $i => [$intitule, $objectifs, $problematiques]) {
                $axe = $centre->axes()->create(compact('intitule', 'objectifs', 'problematiques') + ['ordre' => $i]);
                $axe->coordinateurs()->create([
                    'prenom' => ['Amina', 'Youssef', 'Salma'][$i],
                    'nom' => ['Fictive', 'Exemple', 'Démo'][$i],
                    'grade' => 'PES',
                    'etablissement' => 'FST Marrakech',
                    'ordre' => 0,
                ]);
            }

            $membres = [
                ['Amina', 'Fictive', 'PES', 'FST Marrakech', 'permanent'],
                ['Youssef', 'Exemple', 'PH', 'Faculté des Sciences Semlalia', 'permanent'],
                ['Salma', 'Démo', 'PA', 'FLSH Marrakech', 'permanent'],
                ['Karim', 'Essai', 'PH', 'ENSA Marrakech', 'associe'],
            ];
            foreach ($membres as [$prenom, $nom, $grade, $etablissement, $statut]) {
                $centre->membres()->create(compact('prenom', 'nom', 'grade', 'etablissement', 'statut'));
            }

            $centre->doctorants()->create([
                'prenom' => 'Hamza',
                'nom' => 'Doctorant-Démo',
                'sujet_these' => 'Recharge des nappes et irrigation localisée dans le Haouz',
                'date_premiere_inscription' => '2024-10-15',
                'directeur_these' => 'Amina Fictive',
                'etablissement_inscription' => 'FST Marrakech',
            ]);
            $centre->doctorants()->create([
                'prenom' => 'Nadia',
                'nom' => 'Thèse-Exemple',
                'sujet_these' => 'Les associations d’usagers de l’eau face à la sécheresse',
                'date_premiere_inscription' => '2025-11-03',
                'directeur_these' => 'Salma Démo',
                'etablissement_inscription' => 'FLSH Marrakech',
            ]);

            $centre->partenariats()->create(['type' => 'academiques', 'contenu' => 'Université fictive de Montpellier — co-encadrement de thèses', 'ordre' => 0]);
            $centre->partenariats()->create(['type' => 'socio_economiques', 'contenu' => 'Agence de bassin (partenaire imaginaire)', 'ordre' => 1]);

            $annonces = [
                [Annonce::STATUT_BROUILLON, 'seminaires', 'Séminaire : mesurer l’eau invisible', 'Une matinée sur les nappes souterraines et leurs capteurs.', null],
                [Annonce::STATUT_EN_ATTENTE, 'evenements', 'Journée portes ouvertes du site pilote', 'Visite des installations et rencontre avec les équipes.', null],
                [Annonce::STATUT_REFUSEE, 'appels_projets', 'Appel à communications 2027', 'Colloque régional sur l’eau et le climat.', 'Merci de préciser la date limite d’envoi des propositions.'],
            ];
            foreach ($annonces as $k => [$statut, $type, $titre, $resume, $motif]) {
                $annonce = new Annonce([
                    'type' => $type,
                    'titre' => $titre,
                    'resume' => $resume,
                    'description' => <<<'MD'
## Programme

- **9 h 00** — Accueil des participants
- **9 h 30** — Présentation des _sites pilotes_
- **11 h 00** — Table ronde

> Entrée libre, sur inscription.

Inscriptions : [formulaire en ligne](https://www.uca.ma)
MD,
                    'date_evenement' => now()->addWeeks($k + 2)->toDateString(),
                    'lieu' => 'FST Marrakech, amphithéâtre B',
                ]);
                $annonce->slug = self::SLUG.'-annonce-'.($k + 1);
                $annonce->centre()->associate($centre);
                $annonce->statut = $statut;
                $annonce->motif_refus = $motif;
                $annonce->soumise_at = $statut === Annonce::STATUT_BROUILLON ? null : now()->subDay();
                $annonce->save();
            }
        });

        $this->command?->info('Responsable de démonstration : '.self::EMAIL.' (centre « '.self::SLUG.' »).');
    }
}

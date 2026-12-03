<?php

namespace Database\Seeders;

use App\Models\Annonce;
use App\Models\Centre;
use App\Support\CentreSerializer;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Importe les 2 centres et les 3 articles présents dans l'ancien fichier
 * du frontend (apps/client/src/lib/research-demo-data.ts), puis les publie.
 */
class CentresDemoSeeder extends Seeder
{
    public function run(): void
    {
        $json = json_decode(file_get_contents(__DIR__.'/data/centres-demo.json'), true);

        foreach ($json['centres'] as $i => $c) {
            if (Centre::where('slug', $c['slug'])->exists()) {
                continue;
            }

            $centre = new Centre([
                'nom' => $c['title'],
                'acronyme' => $c['acronym'] ?? null,
                'descripteur' => $c['descriptor'] ?? null,
                'resume' => $c['summary'] ?? null,
                'image_path' => $c['imagePath'] ?? null,
                'image_alt' => $c['imageAlt'] ?? null,
                'accent' => $c['accent'] ?? 'clay',
                'mots_cles' => $c['keywords'] ?? [],
                'presentation_breve' => $c['presentation'] ?? null,
                'domaine_scientifique' => implode("\n\n", $c['scientificDomain'] ?? []),
                'ambition_scientifique' => $c['scientificAmbition'] ?? null,
                'valeur_ajoutee' => $c['addedValue'] ?? null,
                'contribution_universite_territoire' => implode("\n", $c['territorialContribution'] ?? []),
                'projet_federateur' => $c['federalProject'] ?? null,
                'domaines_expertise' => implode("\n", $c['competencies']['domains'] ?? []),
                'competences_scientifiques' => implode("\n", $c['competencies']['scientificSkills'] ?? []),
                'savoir_faire' => implode("\n", $c['competencies']['knowHow'] ?? []),
                'services_prestations' => implode("\n", $c['competencies']['services'] ?? []),
                'rapport_titre' => 'Production scientifique',
                'rapport_description' => $c['scientificProduction'] ?? null,
                'ordre' => $i,
            ]);
            $centre->slug = $c['slug'];
            $centre->save();

            foreach ($c['axes'] ?? [] as $j => $a) {
                $axe = $centre->axes()->create([
                    'intitule' => $a['title'],
                    'objectifs' => implode("\n", $a['objectives'] ?? []),
                    'problematiques' => $a['problematic'] ?? null,
                    'ordre' => $j,
                ]);
                foreach ($a['coordinators'] ?? [] as $k => $nomComplet) {
                    [$prenom, $nom] = $this->decouperNom($nomComplet);
                    $axe->coordinateurs()->create(['prenom' => $prenom, 'nom' => $nom, 'ordre' => $k]);
                }
            }

            foreach ($c['researchers'] ?? [] as $r) {
                [$prenom, $nom] = $this->decouperNom($r['name']);
                $centre->membres()->create([
                    'prenom' => $prenom,
                    'nom' => $nom,
                    'etablissement' => $r['affiliation'] ?? '—',
                    'statut' => Str::startsWith(Str::upper($r['status'] ?? ''), 'ASSOCI') ? 'associe' : 'permanent',
                ]);
            }

            $ordre = 0;
            foreach ($c['partnerships']['academic'] ?? [] as $p) {
                $centre->partenariats()->create(['type' => 'academiques', 'contenu' => $p, 'ordre' => $ordre++]);
            }
            foreach (['socioEconomic' => 'socio_economiques', 'networks' => 'reseaux_consortiums'] as $cle => $type) {
                $texte = $c['partnerships'][$cle] ?? '';
                if ($texte !== '' && ! Str::contains(Str::lower($texte), 'renseign')) {
                    $centre->partenariats()->create(['type' => $type, 'contenu' => $texte, 'ordre' => $ordre++]);
                }
            }

            // Publication : la fiche importée est considérée comme validée.
            $centre->forceFill([
                'statut' => Centre::STATUT_VALIDE,
                'valide_at' => now(),
                'publie_at' => now(),
            ])->save();
            $centre->forceFill(['version_publiee' => CentreSerializer::publique($centre->fresh())])->save();
        }

        $types = ['IA' => 'scientifiques', 'Territoires' => 'scientifiques', 'Regards croisés' => 'evenements'];
        foreach ($json['annonces'] ?? [] as $k => $s) {
            $centre = Centre::where('slug', $s['centerSlug'])->first();
            if (! $centre || Annonce::where('slug', $s['slug'])->exists()) {
                continue;
            }
            $annonce = new Annonce([
                'type' => $types[$s['category']] ?? 'scientifiques',
                'titre' => $s['title'],
                'resume' => $s['summary'],
                'description' => implode("\n\n", $s['body'] ?? []),
                'photo_path' => $s['image']['src'] ?? null,
                'photo_alt' => $s['image']['alt'] ?? null,
            ]);
            $annonce->slug = $s['slug'];
            $annonce->centre()->associate($centre);
            $annonce->statut = 'publie';
            $annonce->publie_at = now()->subDays($k + 1);
            $annonce->save();
        }
    }

    /** « Fatima Zohra Iflahen » → ['Fatima Zohra', 'Iflahen'] */
    protected function decouperNom(string $nomComplet): array
    {
        $parts = preg_split('/\s+/', trim($nomComplet));
        if (count($parts) < 2) {
            return ['', $parts[0] ?? $nomComplet];
        }
        $nom = array_pop($parts);

        return [implode(' ', $parts), $nom];
    }
}

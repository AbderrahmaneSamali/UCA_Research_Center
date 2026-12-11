<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * On the CRIA's page, Omar Bencharef was shown as coordinator of the axis
 * « IA pour le tourisme, le patrimoine et l’attractivité territoriale ». At
 * the University's request this mention is removed, from the fiche being
 * edited and from the published version. He stays listed as a member, and
 * nothing else on the portal changes.
 */
return new class extends Migration
{
    public function up(): void
    {
        $centres = DB::table('centres')
            ->whereIn('slug', ['cria', 'intelligence-artificielle'])
            ->orWhere('acronyme', 'CRIA')
            ->get(['id', 'version_publiee']);

        foreach ($centres as $centre) {
            $axes = DB::table('axes')->where('centre_id', $centre->id)->get(['id', 'intitule'])
                ->filter(fn ($axe) => $this->axeTourisme($axe->intitule))->pluck('id');
            if ($axes->isNotEmpty()) {
                DB::table('axe_coordinateurs')->whereIn('axe_id', $axes)->get(['id', 'nom'])
                    ->filter(fn ($c) => $this->estBencharef($c->nom))
                    ->each(fn ($c) => DB::table('axe_coordinateurs')->where('id', $c->id)->delete());
            }

            $version = $centre->version_publiee ? json_decode($centre->version_publiee, true) : null;
            if (! is_array($version)) {
                continue;
            }
            foreach ($version['axes'] ?? [] as $i => $axe) {
                if ($this->axeTourisme($axe['intitule'] ?? '')) {
                    $version['axes'][$i]['coordinateurs'] = array_values(array_filter(
                        $axe['coordinateurs'] ?? [],
                        fn ($c) => ! $this->estBencharef($c['nom'] ?? ''),
                    ));
                }
            }
            $version['gouvernance'] = array_values(array_filter(
                $version['gouvernance'] ?? [],
                fn ($p) => ! ($this->estBencharef($p['nom'] ?? '') && $this->axeTourisme($p['axe'] ?? '')),
            ));
            DB::table('centres')->where('id', $centre->id)->update(['version_publiee' => json_encode($version)]);
        }
    }

    public function down(): void
    {
        // The mention is not restored.
    }

    private function axeTourisme(string $intitule): bool
    {
        return Str::contains(Str::lower(Str::ascii($intitule)), 'tourisme');
    }

    private function estBencharef(string $nom): bool
    {
        return Str::lower(Str::ascii(trim($nom))) === 'bencharef';
    }
};

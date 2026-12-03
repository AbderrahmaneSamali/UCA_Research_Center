<?php

use App\Support\LiensPrincipaux;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Links managed from the admin « Liens » page, filled with the portal's
 * main pages (sign-in, public site, administration…).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('liens', function (Blueprint $table) {
            $table->id();
            $table->string('rubrique', 60);
            $table->string('libelle', 120);
            $table->string('url', 2048);
            $table->string('description', 255)->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();

            $table->index('position');
        });

        $maintenant = now();
        DB::table('liens')->insert(array_map(
            fn (array $lien, int $i) => $lien + ['position' => $i + 1, 'created_at' => $maintenant, 'updated_at' => $maintenant],
            LiensPrincipaux::LISTE,
            array_keys(LiensPrincipaux::LISTE),
        ));
    }

    public function down(): void
    {
        Schema::dropIfExists('liens');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Only the name and first name of a doctoral student are required: the
 * thesis topic, supervision and institution may be filled in later.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('doctorants', function (Blueprint $table) {
            $table->text('sujet_these')->nullable()->change();
            $table->string('directeur_these')->nullable()->change();
            $table->string('etablissement_inscription')->nullable()->change();
        });
    }

    public function down(): void
    {
        // Empty values must be filled before the columns can be required again.
        foreach (['sujet_these', 'directeur_these', 'etablissement_inscription'] as $colonne) {
            DB::table('doctorants')->whereNull($colonne)->update([$colonne => '']);
        }

        Schema::table('doctorants', function (Blueprint $table) {
            $table->text('sujet_these')->nullable(false)->change();
            $table->string('directeur_these')->nullable(false)->change();
            $table->string('etablissement_inscription')->nullable(false)->change();
        });
    }
};

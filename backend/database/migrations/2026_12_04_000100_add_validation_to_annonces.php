<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Annonces written by a centre's responsables now reach the site only once
 * an administrator has validated them: brouillon → en_attente → publie, or
 * refusee with a reason. Annonces already online stay published.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('annonces', function (Blueprint $table) {
            $table->string('statut', 20)->default('brouillon')->change();
            $table->text('motif_refus')->nullable()->after('statut');
            $table->timestamp('soumise_at')->nullable()->after('motif_refus');
            $table->timestamp('validee_at')->nullable()->after('soumise_at');
            $table->foreignId('validee_par')->nullable()->after('validee_at')->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('annonces', function (Blueprint $table) {
            $table->dropConstrainedForeignId('validee_par');
            $table->dropColumn(['motif_refus', 'soumise_at', 'validee_at']);
        });
        // Annonces waiting or refused go back to drafts, the only other state before.
        DB::table('annonces')->whereNotIn('statut', ['brouillon', 'publie'])->update(['statut' => 'brouillon']);
        Schema::table('annonces', function (Blueprint $table) {
            $table->enum('statut', ['brouillon', 'publie'])->default('brouillon')->change();
        });
    }
};

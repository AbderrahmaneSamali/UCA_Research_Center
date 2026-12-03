<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('centres', function (Blueprint $table) {
            $table->id();

            // Identité (gérée par l'admin à la création)
            $table->string('slug')->unique();
            $table->string('nom');
            $table->string('acronyme', 40)->nullable();
            $table->string('descripteur')->nullable();
            $table->text('resume')->nullable();
            $table->string('image_path')->nullable();
            $table->string('image_alt')->nullable();
            $table->enum('accent', ['clay', 'sand'])->default('clay');
            $table->json('mots_cles')->nullable();

            // 1. Présentation
            $table->text('presentation_breve')->nullable();
            $table->text('domaine_scientifique')->nullable();
            $table->text('ambition_scientifique')->nullable();
            $table->text('valeur_ajoutee')->nullable();
            $table->text('contribution_universite_territoire')->nullable();

            // 2. Projet fédérateur
            $table->text('projet_federateur')->nullable();

            // 6. Compétences et expertises
            $table->text('domaines_expertise')->nullable();
            $table->text('competences_scientifiques')->nullable();
            $table->text('savoir_faire')->nullable();
            $table->text('services_prestations')->nullable();

            // 9. Rapport d'activité
            $table->string('rapport_titre')->nullable();
            $table->text('rapport_description')->nullable();
            $table->string('rapport_fichier_path')->nullable();

            // Circuit de validation : brouillon → soumis → en_revision / valide
            $table->enum('statut', ['brouillon', 'soumis', 'en_revision', 'valide'])->default('brouillon');
            $table->timestamp('soumis_at')->nullable();
            $table->timestamp('valide_at')->nullable();

            // Version publiée sur le site : copie figée lors de la validation par l'admin.
            $table->json('version_publiee')->nullable();
            $table->timestamp('publie_at')->nullable();
            $table->boolean('est_visible')->default(true);
            $table->unsignedInteger('ordre')->default(0);

            $table->timestamps();
        });

        Schema::create('centre_user', function (Blueprint $table) {
            $table->foreignId('centre_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->primary(['centre_id', 'user_id']);
        });

        Schema::create('centre_commentaires', function (Blueprint $table) {
            $table->id();
            $table->foreignId('centre_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->enum('statut', ['brouillon', 'soumis', 'en_revision', 'valide']);
            $table->text('commentaire')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('centre_commentaires');
        Schema::dropIfExists('centre_user');
        Schema::dropIfExists('centres');
    }
};

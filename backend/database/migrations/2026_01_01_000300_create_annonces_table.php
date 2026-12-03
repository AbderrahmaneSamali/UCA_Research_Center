<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 8. Annonces / actualités publiées directement par le responsable du centre
        Schema::create('annonces', function (Blueprint $table) {
            $table->id();
            $table->foreignId('centre_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->enum('type', ['scientifiques', 'seminaires', 'conferences', 'appels_projets', 'distinctions', 'evenements']);
            $table->string('titre');
            $table->string('slug')->unique();
            $table->text('resume')->nullable();
            $table->longText('description')->nullable();
            $table->string('photo_path')->nullable();
            $table->string('photo_alt')->nullable();
            $table->date('date_evenement')->nullable();
            $table->string('lieu')->nullable();
            $table->string('lien_externe')->nullable();
            $table->enum('statut', ['brouillon', 'publie'])->default('brouillon');
            $table->timestamp('publie_at')->nullable();
            // L'admin peut masquer une annonce publiée (modération).
            $table->boolean('masquee')->default(false);
            $table->timestamps();

            $table->index(['statut', 'masquee', 'publie_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('annonces');
    }
};

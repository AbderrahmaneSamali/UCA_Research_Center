<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 3. Axes / équipes scientifiques
        Schema::create('axes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('centre_id')->constrained()->cascadeOnDelete();
            $table->string('intitule');
            $table->text('objectifs')->nullable();
            $table->text('problematiques')->nullable();
            $table->unsignedInteger('ordre')->default(0);
            $table->timestamps();
        });

        Schema::create('axe_coordinateurs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('axe_id')->constrained('axes')->cascadeOnDelete();
            $table->string('nom');
            $table->string('prenom');
            $table->string('grade')->nullable();
            $table->string('etablissement')->nullable();
            $table->string('expertise')->nullable();
            $table->unsignedInteger('ordre')->default(0);
            $table->timestamps();
        });

        // 4. Membres (chercheurs) rattachés aux axes
        Schema::create('membres', function (Blueprint $table) {
            $table->id();
            $table->foreignId('centre_id')->constrained()->cascadeOnDelete();
            $table->foreignId('axe_principal_id')->nullable()->constrained('axes')->nullOnDelete();
            $table->string('nom');
            $table->string('prenom');
            $table->string('grade')->nullable();
            $table->string('etablissement');
            $table->string('laboratoire')->nullable();
            $table->enum('statut', ['permanent', 'associe'])->default('permanent');
            $table->string('email')->nullable();
            $table->string('open_research_url')->nullable();
            $table->string('cv_path')->nullable();
            $table->timestamps();
        });

        // Axes secondaires d'un membre
        Schema::create('axe_membre', function (Blueprint $table) {
            $table->foreignId('axe_id')->constrained('axes')->cascadeOnDelete();
            $table->foreignId('membre_id')->constrained('membres')->cascadeOnDelete();
            $table->primary(['axe_id', 'membre_id']);
        });

        // 5. Doctorants
        Schema::create('doctorants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('centre_id')->constrained()->cascadeOnDelete();
            $table->string('nom');
            $table->string('prenom');
            $table->text('sujet_these');
            $table->date('date_premiere_inscription')->nullable();
            $table->string('directeur_these');
            $table->string('co_directeur_these')->nullable();
            $table->string('etablissement_inscription');
            $table->string('laboratoire')->nullable();
            $table->timestamps();
        });

        // 7. Partenariats
        Schema::create('partenariats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('centre_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['academiques', 'socio_economiques', 'reseaux_consortiums']);
            $table->text('contenu');
            $table->unsignedInteger('ordre')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('partenariats');
        Schema::dropIfExists('doctorants');
        Schema::dropIfExists('axe_membre');
        Schema::dropIfExists('membres');
        Schema::dropIfExists('axe_coordinateurs');
        Schema::dropIfExists('axes');
    }
};

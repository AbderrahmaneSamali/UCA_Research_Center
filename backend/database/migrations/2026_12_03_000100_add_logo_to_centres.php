<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('centres', function (Blueprint $table) {
            $table->string('logo_fichier', 80)->nullable();
            $table->char('logo_couleur', 7)->nullable();
            $table->boolean('logo_accent_actif')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('centres', function (Blueprint $table) {
            $table->dropColumn(['logo_fichier', 'logo_couleur', 'logo_accent_actif']);
        });
    }
};

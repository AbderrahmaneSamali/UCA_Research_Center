<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('centres', function (Blueprint $table) {
            $table->string('video_intro_fichier', 80)->nullable();
            $table->text('video_intro_transcription')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('centres', function (Blueprint $table) {
            $table->dropColumn(['video_intro_fichier', 'video_intro_transcription']);
        });
    }
};

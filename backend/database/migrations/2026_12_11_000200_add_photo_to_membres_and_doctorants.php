<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Optional photo, shown on the person's card on the centre's page.
        Schema::table('membres', function (Blueprint $table) {
            $table->string('photo_path')->nullable();
        });
        Schema::table('doctorants', function (Blueprint $table) {
            $table->string('photo_path')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('membres', function (Blueprint $table) {
            $table->dropColumn('photo_path');
        });
        Schema::table('doctorants', function (Blueprint $table) {
            $table->dropColumn('photo_path');
        });
    }
};

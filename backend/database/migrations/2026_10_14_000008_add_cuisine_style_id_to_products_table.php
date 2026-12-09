<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('products', 'cuisine_style_id')) {
            Schema::table('products', function (Blueprint $table) {
                $table->foreignId('cuisine_style_id')
                      ->nullable()
                      ->after('category_id')
                      ->constrained('cuisine_styles')
                      ->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('products', 'cuisine_style_id')) {
            Schema::table('products', function (Blueprint $table) {
                $table->dropForeign(['cuisine_style_id']);
                $table->dropColumn('cuisine_style_id');
            });
        }
    }
};

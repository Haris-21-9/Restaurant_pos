<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('recipes', function (Blueprint $table) {
            if (!Schema::hasColumn('recipes', 'ingredient_id')) {
                $table->foreignId('ingredient_id')->nullable()->after('product_id')->constrained('ingredients')->cascadeOnDelete();
            }
            if (!Schema::hasColumn('recipes', 'quantity_required')) {
                $table->decimal('quantity_required', 10, 2)->default(1.00)->after('ingredient_id');
            }
        });
    }

    public function down(): void
    {
        Schema::table('recipes', function (Blueprint $table) {
            if (Schema::hasColumn('recipes', 'ingredient_id')) {
                $table->dropForeign(['ingredient_id']);
                $table->dropColumn('ingredient_id');
            }
            if (Schema::hasColumn('recipes', 'quantity_required')) {
                $table->dropColumn('quantity_required');
            }
        });
    }
};

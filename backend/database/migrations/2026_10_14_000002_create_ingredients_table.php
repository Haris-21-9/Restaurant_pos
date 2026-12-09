<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('ingredients')) {
            Schema::create('ingredients', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('unit')->default('kg'); // kg, g, l, pcs
                $table->decimal('cost_per_unit', 10, 2)->default(0.00);
                $table->decimal('stock_quantity', 10, 2)->default(0.00);
                $table->decimal('reorder_threshold', 10, 2)->default(5.00);
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('ingredients');
    }
};

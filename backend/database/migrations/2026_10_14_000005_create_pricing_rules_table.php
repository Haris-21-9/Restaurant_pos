<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('pricing_rules')) {
            Schema::create('pricing_rules', function (Blueprint $table) {
                $table->id();
                $table->string('title');
                $table->decimal('discount_percentage', 5, 2)->default(0.00);
                $table->time('start_time')->nullable();
                $table->time('end_time')->nullable();
                $table->string('days_of_week')->nullable(); // JSON or comma separated: e.g. ["Mon","Tue"]
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('pricing_rule_products')) {
            Schema::create('pricing_rule_products', function (Blueprint $table) {
                $table->id();
                $table->foreignId('pricing_rule_id')->constrained('pricing_rules')->cascadeOnDelete();
                $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('pricing_rule_products');
        Schema::dropIfExists('pricing_rules');
    }
};

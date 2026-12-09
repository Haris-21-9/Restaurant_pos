<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('attendances')) {
            Schema::create('attendances', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->unsignedBigInteger('employee_id')->nullable()->index();
                $table->date('date')->index();
                $table->time('scheduled_start_time')->nullable();
                $table->time('scheduled_end_time')->nullable();
                $table->timestamp('sign_in_time')->nullable();
                $table->timestamp('sign_out_time')->nullable();
                $table->string('status', 30)->default('Present');
                $table->decimal('leave_hours', 8, 2)->default(0.00);
                $table->decimal('total_worked_hours', 8, 2)->nullable();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('attendances');
    }
};

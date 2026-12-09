<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('employee_shifts', 'status')) {
            Schema::table('employee_shifts', function (Blueprint $table) {
                $table->string('status')->default('active')->after('total_hours');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('employee_shifts', 'status')) {
            Schema::table('employee_shifts', function (Blueprint $table) {
                $table->dropColumn('status');
            });
        }
    }
};

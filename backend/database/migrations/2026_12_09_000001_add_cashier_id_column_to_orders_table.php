<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Disable transaction wrapping so partial DDL statements don't abort in Postgres.
     */
    public $withinTransaction = false;

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('orders') && !Schema::hasColumn('orders', 'cashier_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->unsignedBigInteger('cashier_id')->nullable()->after('id')->index();

                if (Schema::hasTable('users')) {
                    $table->foreign('cashier_id')
                        ->references('id')
                        ->on('users')
                        ->nullOnDelete();
                }
            });

            // Backfill orders.cashier_id from order_cashiers if available
            if (Schema::hasTable('order_cashiers')) {
                $rows = DB::table('order_cashiers')->get();
                foreach ($rows as $row) {
                    DB::table('orders')
                        ->where('id', $row->order_id)
                        ->whereNull('cashier_id')
                        ->update(['cashier_id' => $row->cashier_id]);
                }
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('orders') && Schema::hasColumn('orders', 'cashier_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->dropForeign(['cashier_id']);
                $table->dropColumn('cashier_id');
            });
        }
    }
};

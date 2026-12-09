<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Disable transaction wrapping so partial statements don't abort in Postgres
     */
    public $withinTransaction = false;

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Ensure admin user (id: 1) exists in users table
        if (Schema::hasTable('users')) {
            $adminExists = DB::table('users')->where('id', 1)->exists();
            if (!$adminExists) {
                DB::table('users')->insertOrIgnore([
                    'id'         => 1,
                    'name'       => 'System Admin',
                    'email'      => 'admin@admin.com',
                    'password'   => bcrypt('admin123'),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            // Sync existing employees into users table so foreign keys match
            if (Schema::hasTable('employees')) {
                $employees = DB::table('employees')->get();
                foreach ($employees as $emp) {
                    $userExists = DB::table('users')->where('id', $emp->id)->exists();
                    if (!$userExists) {
                        DB::table('users')->insertOrIgnore([
                            'id'         => $emp->id,
                            'name'       => $emp->name ?? 'Cashier Staff',
                            'email'      => $emp->email ?? ('cashier_' . $emp->id . '@restaurant.com'),
                            'password'   => $emp->password ?? bcrypt('password123'),
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    }
                }
            }
        }

        // 2. Ensure order_cashiers table exists with foreign key constraints
        if (!Schema::hasTable('order_cashiers')) {
            Schema::create('order_cashiers', function (Blueprint $table) {
                $table->unsignedBigInteger('order_id')->primary();
                $table->unsignedBigInteger('cashier_id')->index();
                $table->timestamps();

                $table->foreign('order_id')
                      ->references('id')
                      ->on('orders')
                      ->onDelete('cascade');

                if (Schema::hasTable('users')) {
                    $table->foreign('cashier_id')
                          ->references('id')
                          ->on('users')
                          ->onDelete('cascade');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('order_cashiers')) {
            Schema::dropIfExists('order_cashiers');
        }
    }
};


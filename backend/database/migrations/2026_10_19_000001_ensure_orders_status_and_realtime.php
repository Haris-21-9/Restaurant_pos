<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('orders')) {
            Schema::table('orders', function (Blueprint $table) {
                if (!Schema::hasColumn('orders', 'status')) {
                    $table->string('status', 50)->default('Pending');
                }
            });

            // If running on PostgreSQL with Supabase, configure replica identity and realtime publication
            if (DB::getDriverName() === 'pgsql') {
                try {
                    DB::statement("ALTER TABLE orders REPLICA IDENTITY FULL;");
                } catch (\Throwable $e) {
                    // Suppress if already set or insufficient privilege
                }

                try {
                    DB::statement("
                        DO $$
                        BEGIN
                            IF NOT EXISTS (
                                SELECT 1 FROM pg_publication_tables 
                                WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders'
                            ) THEN
                                ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
                            END IF;
                        END $$;
                    ");
                } catch (\Throwable $e) {
                    // Suppress if already added
                }
            }
        }
    }

    public function down(): void
    {
        // No-op rollback to preserve orders schema
    }
};

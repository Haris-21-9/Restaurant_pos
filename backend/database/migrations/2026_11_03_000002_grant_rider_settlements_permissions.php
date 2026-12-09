<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared("
            GRANT ALL ON public.rider_settlements TO anon, authenticated, service_role;
            GRANT ALL ON public.fleet_settings TO anon, authenticated, service_role;
            GRANT ALL ON SEQUENCE public.fleet_settings_id_seq TO anon, authenticated, service_role;
        ");
    }

    public function down(): void
    {
    }
};


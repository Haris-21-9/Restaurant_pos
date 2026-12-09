<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $appUrl = rtrim(config('app.url', 'http://127.0.0.1:8000'), '/');

        $defaults = [
            'app_name'           => 'Multani POS',
            'pos_brand_name'     => 'Multani POS',
            'kitchen_brand_name' => 'Multani Kitchen',
            'login_brand_name'   => 'Multani POS Login',
            'kds_brand_name'     => 'Multani Kitchen',
            'app_logo'           => $appUrl . '/storage/branding/logo.svg',
            'app_favicon'        => $appUrl . '/storage/branding/favicon.ico',
            'tax_rate'           => '5.0',
            'currency'           => 'Rs. ',
            'restaurant_name'    => 'Multani POS Restaurant',
        ];

        foreach ($defaults as $key => $value) {
            Setting::updateOrCreate(
                ['key' => $key],
                ['value' => $value]
            );
        }
    }
}

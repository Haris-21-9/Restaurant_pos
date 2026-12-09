<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\CuisineStyle;
use App\Models\Employee;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Supplier;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Cuisine Styles
        $desi = CuisineStyle::firstOrCreate(['name' => 'Desi Multani']);
        $mughlai = CuisineStyle::firstOrCreate(['name' => 'Mughlai Feast']);
        $bbqStyle = CuisineStyle::firstOrCreate(['name' => 'Charcoal BBQ']);
        $beverages = CuisineStyle::firstOrCreate(['name' => 'Traditional Beverages']);

        // 2. Categories
        $karahi = Category::create(['name' => 'Traditional Karahi', 'station' => 'Main Kitchen']);
        $bbq = Category::create(['name' => 'BBQ & Grills', 'station' => 'BBQ Station']);
        $rice = Category::create(['name' => 'Biryani & Rice', 'station' => 'Rice & Pot']);
        $breads = Category::create(['name' => 'Breads & Naan', 'station' => 'Tandoor']);
        $drinks = Category::create(['name' => 'Beverages & Desserts', 'station' => 'Beverage Bar']);

        // 3. Products + Inventories
        $items = [
            [
                'category_id'      => $karahi->id,
                'cuisine_style_id' => $desi->id,
                'name'             => 'Multani Mutton Karahi (Full)',
                'sku'              => 'MK-MUT-01',
                'price'            => 2800.00,
                'units_sold'       => 28,
                'description'      => 'Tender Multani mutton simmered in fresh tomatoes, green chilies, and black pepper.',
                'image_url'        => 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80',
                'stock'            => 25,
                'reorder'          => 8,
            ],
            [
                'category_id'      => $karahi->id,
                'cuisine_style_id' => $desi->id,
                'name'             => 'Special Chicken Desi Ghee Karahi',
                'sku'              => 'MK-CHK-01',
                'price'            => 1750.00,
                'units_sold'       => 45,
                'description'      => 'Prepared with pure desi butter/ghee and aromatic spice blend.',
                'image_url'        => 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
                'stock'            => 40,
                'reorder'          => 10,
            ],
            [
                'category_id'      => $bbq->id,
                'cuisine_style_id' => $bbqStyle->id,
                'name'             => 'Chicken Malai Boti Platter',
                'sku'              => 'BBQ-BOTI-01',
                'price'            => 950.00,
                'units_sold'       => 62,
                'description'      => 'Boneless chicken cubes marinated with thick cream, cheese, and mild spices.',
                'image_url'        => 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=600&q=80',
                'stock'            => 50,
                'reorder'          => 12,
            ],
            [
                'category_id'      => $bbq->id,
                'cuisine_style_id' => $bbqStyle->id,
                'name'             => 'Mutton Seekh Kabab (4 pcs)',
                'sku'              => 'BBQ-KB-01',
                'price'            => 1100.00,
                'units_sold'       => 35,
                'description'      => 'Minced mutton with herbs, skewered and grilled over slow coals.',
                'image_url'        => 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
                'stock'            => 30,
                'reorder'          => 8,
            ],
            [
                'category_id'      => $rice->id,
                'cuisine_style_id' => $mughlai->id,
                'name'             => 'Special Multani Dum Biryani',
                'sku'              => 'RC-BIR-01',
                'price'            => 650.00,
                'units_sold'       => 84,
                'description'      => 'Aromatic basmati rice layered with spiced marinated chicken and saffron.',
                'image_url'        => 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
                'stock'            => 60,
                'reorder'          => 15,
            ],
            [
                'category_id'      => $breads->id,
                'cuisine_style_id' => $desi->id,
                'name'             => 'Roghni Roghani Naan',
                'sku'              => 'BR-ROG-01',
                'price'            => 90.00,
                'units_sold'       => 150,
                'description'      => 'Soft traditional clay oven naan topped with sesame seeds and clarified butter.',
                'image_url'        => 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=600&q=80',
                'stock'            => 120,
                'reorder'          => 30,
            ],
            [
                'category_id'      => $breads->id,
                'cuisine_style_id' => $desi->id,
                'name'             => 'Garlic Butter Naan',
                'sku'              => 'BR-GAR-01',
                'price'            => 120.00,
                'units_sold'       => 95,
                'description'      => 'Crushed garlic and fresh coriander glazed with melted salted butter.',
                'image_url'        => 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=600&q=80',
                'stock'            => 80,
                'reorder'          => 20,
            ],
            [
                'category_id'      => $drinks->id,
                'cuisine_style_id' => $beverages->id,
                'name'             => 'Multani Sohan Halwa Shake',
                'sku'              => 'DRK-SHK-01',
                'price'            => 380.00,
                'units_sold'       => 55,
                'description'      => 'Signature dessert shake blended with authentic Hafiz Multani Sohan Halwa.',
                'image_url'        => 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80',
                'stock'            => 45,
                'reorder'          => 10,
            ],
            [
                'category_id'      => $drinks->id,
                'cuisine_style_id' => $beverages->id,
                'name'             => 'Fresh Mint Lemonade',
                'sku'              => 'DRK-LMN-01',
                'price'            => 220.00,
                'units_sold'       => 70,
                'description'      => 'Chilled refreshing lemon cooler infused with garden mint.',
                'image_url'        => 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
                'stock'            => 75,
                'reorder'          => 15,
            ],
        ];

        $createdProducts = [];
        foreach ($items as $item) {
            $product = Product::create([
                'category_id'      => $item['category_id'],
                'cuisine_style_id' => $item['cuisine_style_id'],
                'name'             => $item['name'],
                'sku'              => $item['sku'],
                'price'            => $item['price'],
                'units_sold'       => $item['units_sold'],
                'description'      => $item['description'],
                'image_url'        => $item['image_url'],
                'is_available'     => true,
            ]);

            $product->inventory()->create([
                'quantity_in_stock' => $item['stock'],
                'reorder_level'     => $item['reorder'],
            ]);

            $createdProducts[] = $product;
        }

        // 4. Employees with Auth Credentials
        Employee::create([
            'employee_code' => 'EMP-ADM-001',
            'name'          => 'Haris Javed',
            'email'         => 'admin@multanipos.com',
            'phone'         => '+92 300 1234567',
            'role'          => 'Admin',
            'department'    => 'Management',
            'shift_timing'  => 'Full-Time (Morning/Evening)',
            'status'        => 'Active',
            'password'      => 'password123',
            'hourly_rate'   => 500.00,
        ]);

        Employee::create([
            'employee_code' => 'EMP-CSH-002',
            'name'          => 'Ali Raza',
            'email'         => 'cashier@multanipos.com',
            'phone'         => '+92 312 9876543',
            'role'          => 'Cashier',
            'department'    => 'Front Desk / Billing',
            'shift_timing'  => 'Day Shift (11 AM - 8 PM)',
            'status'        => 'Active',
            'password'      => 'password123',
            'hourly_rate'   => 250.00,
        ]);

        Employee::create([
            'employee_code' => 'EMP-CHF-003',
            'name'          => 'Chef Farooq',
            'email'         => 'chef@multanipos.com',
            'phone'         => '+92 333 4567890',
            'role'          => 'Chef',
            'department'    => 'Main Kitchen',
            'shift_timing'  => 'Evening Rush (4 PM - 12 AM)',
            'status'        => 'Active',
            'password'      => 'password123',
            'hourly_rate'   => 400.00,
        ]);

        // 5. Suppliers
        Supplier::create([
            'company_name'   => 'Multan Fresh Meat Wholesale',
            'contact_person' => 'Tariq Butt',
            'phone'          => '+92 301 5551234',
            'email'          => 'tariq@multanmeat.com',
            'address'        => 'Cattle Market Road, Multan',
            'category'       => 'Meat & Poultry',
            'status'         => 'Active',
        ]);

        Supplier::create([
            'company_name'   => 'Punjab Dairy & Spices Ltd',
            'contact_person' => 'Hamid Sheikh',
            'phone'          => '+92 321 8884321',
            'email'          => 'hamid@punjabdairy.com',
            'address'        => 'Grain Market, Multan',
            'category'       => 'Dairy & Spices',
            'status'         => 'Active',
        ]);

        Supplier::create([
            'company_name'   => 'Al-Madina Farm Vegetables',
            'contact_person' => 'Zubair Qureshi',
            'phone'          => '+92 345 7771122',
            'email'          => 'zubair@almadinafarm.com',
            'address'        => 'Vehari Chowk, Multan',
            'category'       => 'Fresh Vegetables',
            'status'         => 'Active',
        ]);

        // 6. Test Orders with Order Items
        if (count($createdProducts) >= 4) {
            $order1 = Order::create([
                'order_number'     => 'ORD-' . strtoupper(Str::random(6)),
                'table_number'     => 'Table 4',
                'customer_name'    => 'Chaudhry Waqas',
                'customer_phone'   => '+92 300 4455667',
                'notes'            => 'Extra green chilies in Karahi, well done naan.',
                'subtotal'         => 3840.00,
                'tax'              => 614.40,
                'discount'         => 0.00,
                'delivery_fee'     => 0.00,
                'grand_total'      => 4454.40,
                'payment_method'   => 'Cash',
                'status'           => 'Completed',
            ]);

            $order1->orderItems()->createMany([
                ['product_id' => $createdProducts[0]->id, 'quantity' => 1, 'unit_price' => 2800.00],
                ['product_id' => $createdProducts[4]->id, 'quantity' => 1, 'unit_price' => 650.00],
                ['product_id' => $createdProducts[5]->id, 'quantity' => 3, 'unit_price' => 90.00],
                ['product_id' => $createdProducts[7]->id, 'quantity' => 1, 'unit_price' => 120.00],
            ]);

            $order2 = Order::create([
                'order_number'     => 'ORD-' . strtoupper(Str::random(6)),
                'table_number'     => 'Table 9',
                'customer_name'    => 'Sultan Mehmood',
                'customer_phone'   => '+92 322 1122334',
                'notes'            => 'Serve BBQ hot with mint raita.',
                'subtotal'         => 2050.00,
                'tax'              => 328.00,
                'discount'         => 100.00,
                'delivery_fee'     => 0.00,
                'grand_total'      => 2278.00,
                'payment_method'   => 'Card',
                'status'           => 'In Kitchen',
            ]);

            $order2->orderItems()->createMany([
                ['product_id' => $createdProducts[2]->id, 'quantity' => 1, 'unit_price' => 950.00],
                ['product_id' => $createdProducts[3]->id, 'quantity' => 1, 'unit_price' => 1100.00],
            ]);
        }
    }
}

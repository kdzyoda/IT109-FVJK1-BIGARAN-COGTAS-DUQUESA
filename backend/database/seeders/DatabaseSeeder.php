<?php

namespace Database\Seeders;

use App\Models\CampusLocation;
use App\Models\Canteen;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $accounts = [
            ['admin01',    'Admin User',    'admin'],
            ['vendor01',   'Vendor User',   'vendor'],
            ['runner01',   'Runner User',   'deliveryperson'],
            ['customer01', 'Customer User', 'customer'],
        ];

        $users = [];
        foreach ($accounts as [$username, $name, $role]) {
            $user = User::firstOrNew(['username' => $username]);
            $user->name = $name;
            $user->email = "{$username}@paddlergo.test";
            $user->password = Hash::make('Passw0rd!');
            $user->role = $role;
            $user->is_active = true;
            $user->psgc_region_code = '160000000';
            $user->psgc_region_name = 'Caraga (Region XIII)';
            $user->psgc_province_code = '160200000';
            $user->psgc_province_name = 'Agusan del Norte';
            $user->psgc_city_code = '160202000';
            $user->psgc_city_name = 'City of Butuan';
            $user->psgc_barangay_code = '160202005';
            $user->psgc_barangay_name = 'Ampayon';
            $user->save();
            $users[$role] = $user;
        }

        $campus = CampusLocation::firstOrCreate(
            ['name' => 'CSU Main Campus - Ampayon'],
            ['location_type' => 'campus', 'description' => 'Caraga State University Main Campus', 'is_active' => true]
        );

        $ccis = CampusLocation::firstOrCreate(
            ['name' => 'CCIS Building'],
            ['parent_location_id' => $campus->id, 'location_type' => 'building', 'description' => 'College of Computing and Information Sciences', 'is_active' => true]
        );

        CampusLocation::firstOrCreate(
            ['name' => 'Main Library'],
            ['parent_location_id' => $campus->id, 'location_type' => 'building', 'description' => 'CSU Main Library Lobby', 'is_active' => true]
        );

        $canteenHub = CampusLocation::firstOrCreate(
            ['name' => 'University Canteen Complex'],
            ['parent_location_id' => $campus->id, 'location_type' => 'building', 'description' => 'Main Campus Food Stalls', 'is_active' => true]
        );

        $canteen = Canteen::firstOrCreate(
            ['name' => 'Paddler Kitchen Stall 1'],
            [
                'vendor_id' => $users['vendor']->id,
                'campus_location_id' => $canteenHub->id,
                'description' => 'Affordable student rice meals and drinks.',
                'contact_number' => '09171234567',
                'physical_address' => 'Stall 1, University Canteen Complex',
                'status' => 'active',
                'approved_by' => $users['admin']->id,
                'approved_at' => now(),
            ]
        );

        $riceMeals = MenuCategory::firstOrCreate(
            ['canteen_id' => $canteen->id, 'name' => 'Rice Meals'],
            ['description' => 'Hot student budget meals', 'display_order' => 1, 'is_active' => true]
        );

        $drinks = MenuCategory::firstOrCreate(
            ['canteen_id' => $canteen->id, 'name' => 'Beverages'],
            ['description' => 'Cold refreshments', 'display_order' => 2, 'is_active' => true]
        );

        MenuItem::firstOrCreate(
            ['canteen_id' => $canteen->id, 'name' => 'Chicken Pastil w/ Egg'],
            [
                'category_id' => $riceMeals->id,
                'description' => 'Steamed rice topped with shredded chicken pastil and fried egg.',
                'price' => 55.00,
                'availability_status' => 'available',
            ]
        );

        MenuItem::firstOrCreate(
            ['canteen_id' => $canteen->id, 'name' => 'Pork Sisig Rice Bowl'],
            [
                'category_id' => $riceMeals->id,
                'description' => 'Crispy pork sisig with Java rice.',
                'price' => 75.00,
                'availability_status' => 'available',
            ]
        );

        MenuItem::firstOrCreate(
            ['canteen_id' => $canteen->id, 'name' => 'Iced Calamansi Juice'],
            [
                'category_id' => $drinks->id,
                'description' => 'Freshly squeezed 16oz iced calamansi.',
                'price' => 25.00,
                'availability_status' => 'available',
            ]
        );

        UserAddress::firstOrCreate(
            ['user_id' => $users['customer']->id, 'label' => 'CCIS Lab 2'],
            [
                'campus_location_id' => $ccis->id,
                'recipient_name' => $users['customer']->name,
                'contact_number' => '09181234567',
                'address_details' => '2nd Floor, CCIS Computer Lab 2',
                'delivery_instructions' => 'Call or message upon arrival at CCIS lobby.',
                'is_default' => true,
            ]
        );
    }
}

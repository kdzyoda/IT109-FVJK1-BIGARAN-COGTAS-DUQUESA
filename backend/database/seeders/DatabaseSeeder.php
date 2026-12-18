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

        $library = CampusLocation::firstOrCreate(
            ['name' => 'Main Library'],
            ['parent_location_id' => $campus->id, 'location_type' => 'building', 'description' => 'CSU Main Library Lobby', 'is_active' => true]
        );

        $canteenHub = CampusLocation::firstOrCreate(
            ['name' => 'University Canteen Complex'],
            ['parent_location_id' => $campus->id, 'location_type' => 'building', 'description' => 'Main Campus Food Stalls', 'is_active' => true]
        );

        $canteenDefs = [
            ['Main Canteen Grill', 'Rice meals and grilled favorites', $canteenHub->id],
            ['CCIS Snack Hub', 'Quick bites and drinks', $ccis->id],
            ['Library Cafe', 'Coffee, pastries and light meals', $library->id],
        ];

        $canteens = [];
        $categories = [];
        foreach ($canteenDefs as [$cName, $cDesc, $locId]) {
            $canteen = Canteen::firstOrCreate(
                ['name' => $cName],
                [
                    'vendor_id' => $users['vendor']->id,
                    'campus_location_id' => $locId,
                    'description' => $cDesc,
                    'contact_number' => '09171234567',
                    'physical_address' => $cName . ', CSU Main Campus',
                    'status' => 'active',
                    'approved_by' => $users['admin']->id,
                    'approved_at' => now(),
                ]
            );
            $canteens[] = $canteen;
            $categories[] = MenuCategory::firstOrCreate(
                ['canteen_id' => $canteen->id, 'name' => 'Main Menu'],
                ['description' => $cDesc, 'display_order' => 1, 'is_active' => true]
            );
        }

        $items = [
            [0, 'Chicken Adobo Rice', 'Tender chicken in soy and vinegar with garlic rice.', 85.00],
            [0, 'Pork Sisig', 'Sizzling chopped pork with onions, chili and egg.', 120.00],
            [0, 'Beef Tapa', 'Garlicky cured beef with fried egg and rice.', 110.00],
            [1, 'Lumpiang Shanghai', 'Crispy pork spring rolls with sweet chili dip.', 60.00],
            [1, 'Pancit Canton', 'Stir-fried noodles with vegetables and chicken.', 75.00],
            [1, 'Iced Calamansi Juice', 'Fresh calamansi, cold and refreshing.', 35.00],
            [2, 'Iced Latte', 'Espresso with cold milk over ice.', 90.00],
            [2, 'Ensaymada', 'Soft buttery bun topped with sugar and cheese.', 45.00],
            [2, 'Tuna Sandwich', 'Toasted bread with creamy tuna filling.', 70.00],
        ];

        foreach ($items as [$cIdx, $iName, $iDesc, $iPrice]) {
            MenuItem::firstOrCreate(
                ['canteen_id' => $canteens[$cIdx]->id, 'name' => $iName],
                [
                    'category_id' => $categories[$cIdx]->id,
                    'description' => $iDesc,
                    'price' => $iPrice,
                    'availability_status' => 'available',
                ]
            );
        }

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

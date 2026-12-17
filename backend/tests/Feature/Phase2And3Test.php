<?php

namespace Tests\Feature;

use App\Mail\OrderStatusMail;
use App\Models\Cart;
use App\Models\DeliveryJob;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesPaddlerGoData;
use Tests\TestCase;

class Phase2And3Test extends TestCase
{
    use CreatesPaddlerGoData;
    use RefreshDatabase;

    public function test_campus_locations_endpoints_and_rbac(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $admin = User::factory()->create(['role' => 'admin']);

        Sanctum::actingAs($customer);
        $this->postJson('/api/admin/campus-locations', [
            'name' => 'Unauthorized Building',
            'location_type' => 'building',
        ])->assertStatus(403);

        Sanctum::actingAs($admin);
        $this->postJson('/api/admin/campus-locations', [
            'name' => 'CEIT Building',
            'location_type' => 'building',
        ])->assertStatus(201);

        Sanctum::actingAs($customer);
        $this->getJson('/api/campus-locations')
            ->assertOk()
            ->assertJsonFragment(['name' => 'CEIT Building']);
    }

    public function test_verify_payment_syncs_paymongo_session_and_marks_order_paid(): void
    {
        Mail::fake();
        config(['services.paymongo.secret_key' => 'sk_test_mock_key']);

        Http::fake([
            'https://api.paymongo.com/v1/checkout_sessions/cs_sync_123' => Http::response([
                'data' => [
                    'id' => 'cs_sync_123',
                    'attributes' => [
                        'payment_method_used' => 'gcash',
                        'payments' => [
                            ['id' => 'pay_sync_456', 'attributes' => ['status' => 'paid']],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $customer = User::factory()->create(['role' => 'customer']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $location = $this->createCampusLocation();
        $canteen = $this->createCanteen([
            'vendor_id' => $vendor->id,
            'campus_location_id' => $location->id,
        ]);

        $order = Order::create([
            'order_number' => 'PG-SYNC-001',
            'customer_id' => $customer->id,
            'canteen_id' => $canteen->id,
            'campus_location_id' => $location->id,
            'recipient_name' => $customer->name,
            'contact_number' => '09171234567',
            'delivery_address' => 'CCIS Lobby',
            'subtotal' => '100.00',
            'delivery_fee' => '10.00',
            'total_amount' => '110.00',
            'status' => 'pending',
            'placed_at' => now(),
        ]);

        Payment::create([
            'order_id' => $order->id,
            'provider' => 'paymongo',
            'paymongo_checkout_id' => 'cs_sync_123',
            'amount_centavos' => 11000,
            'status' => 'pending',
            'checkout_url' => 'https://checkout.paymongo.com/cs_sync_123',
        ]);

        Sanctum::actingAs($customer);
        $this->postJson("/api/orders/{$order->id}/verify-payment")
            ->assertOk()
            ->assertJsonPath('data.status', 'paid');

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'status' => 'paid',
            'paymongo_payment_id' => 'pay_sync_456',
        ]);
        Mail::assertSent(OrderStatusMail::class);
    }

    public function test_deactivated_user_cannot_login(): void
    {
        $user = User::factory()->create([
            'username' => 'inactive_user1',
            'password' => bcrypt('Passw0rd!'),
            'is_active' => false,
        ]);

        $this->postJson('/api/login', [
            'login' => $user->username,
            'password' => 'Passw0rd!',
        ])->assertStatus(403);
    }

    public function test_database_seeder_populates_demo_data_idempotently(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseHas('users', ['username' => 'admin01', 'role' => 'admin']);
        $this->assertDatabaseHas('users', ['username' => 'vendor01', 'role' => 'vendor']);
        $this->assertDatabaseHas('users', ['username' => 'runner01', 'role' => 'deliveryperson']);
        $this->assertDatabaseHas('users', ['username' => 'customer01', 'role' => 'customer']);
        $this->assertDatabaseHas('canteens', ['name' => 'Paddler Kitchen Stall 1', 'status' => 'active']);
        $this->assertDatabaseCount('menu_items', 3);
    }
}

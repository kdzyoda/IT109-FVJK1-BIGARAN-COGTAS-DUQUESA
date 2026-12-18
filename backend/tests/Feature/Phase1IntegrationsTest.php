<?php

namespace Tests\Feature;

use App\Mail\OrderStatusMail;
use App\Models\Cart;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesPaddlerGoData;
use Tests\TestCase;

class Phase1IntegrationsTest extends TestCase
{
    use CreatesPaddlerGoData;
    use RefreshDatabase;

    public function test_paymongo_checkout_and_webhook_flow(): void
    {
        Mail::fake();
        config([
            'services.paymongo.secret_key' => 'sk_test_mock_key',
            'services.paymongo.webhook_secret' => 'whsec_test_secret',
            'services.paddlergo.delivery_fee_centavos' => 1000,
        ]);

        Http::fake([
            'https://api.paymongo.com/v1/checkout_sessions' => Http::response([
                'data' => [
                    'id' => 'cs_test_12345',
                    'attributes' => [
                        'checkout_url' => 'https://checkout.paymongo.com/cs_test_12345',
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
        $item = $this->createMenuItem($canteen, ['price' => '75.00']);
        $address = $this->createAddress($customer, ['campus_location_id' => $location->id]);

        $cart = Cart::create(['customer_id' => $customer->id, 'canteen_id' => $canteen->id]);
        $cart->items()->create(['menu_item_id' => $item->id, 'quantity' => 2]);

        Sanctum::actingAs($customer);

        $checkoutRes = $this->postJson('/api/orders/checkout', [
            'user_address_id' => $address->id,
        ]);

        $checkoutRes->assertStatus(201)
            ->assertJsonPath('checkout_url', 'https://checkout.paymongo.com/cs_test_12345')
            ->assertJsonPath('data.delivery_fee', '10.00')
            ->assertJsonPath('data.total_amount', '160.00');

        $orderId = $checkoutRes->json('data.id');

        $webhookPayload = json_encode([
            'data' => [
                'attributes' => [
                    'type' => 'checkout_session.payment.paid',
                    'data' => [
                        'id' => 'cs_test_12345',
                        'attributes' => [
                            'payment_method_used' => 'gcash',
                            'payments' => [['id' => 'pay_test_999']],
                            'metadata' => ['order_id' => (string) $orderId],
                        ],
                    ],
                ],
            ],
        ]);

        $ts = time();
        $sig = hash_hmac('sha256', "{$ts}.{$webhookPayload}", 'whsec_test_secret');

        $webhookRes = $this->call(
            'POST',
            '/api/webhooks/paymongo',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_PAYMONGO_SIGNATURE' => "t={$ts},te={$sig}",
            ],
            $webhookPayload
        );

        $webhookRes->assertOk();

        $this->assertDatabaseHas('orders', ['id' => $orderId, 'status' => 'paid']);
        $this->assertDatabaseHas('payments', [
            'order_id' => $orderId,
            'status' => 'paid',
            'paymongo_payment_id' => 'pay_test_999',
        ]);
        Mail::assertSent(OrderStatusMail::class);
    }

    public function test_paymongo_webhook_records_payment_failed(): void
    {
        config(['services.paymongo.webhook_secret' => 'whsec_test_secret']);

        $customer = User::factory()->create(['role' => 'customer']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $location = $this->createCampusLocation();
        $canteen = $this->createCanteen([
            'vendor_id' => $vendor->id,
            'campus_location_id' => $location->id,
        ]);

        $order = Order::create([
            'order_number' => 'PG-FAIL-001',
            'customer_id' => $customer->id,
            'canteen_id' => $canteen->id,
            'campus_location_id' => $location->id,
            'recipient_name' => $customer->name,
            'contact_number' => '09171234567',
            'delivery_address' => 'CCIS Lobby',
            'subtotal' => '50.00',
            'delivery_fee' => '10.00',
            'total_amount' => '60.00',
            'status' => 'pending',
            'placed_at' => now(),
        ]);

        \App\Models\Payment::create([
            'order_id' => $order->id,
            'provider' => 'paymongo',
            'paymongo_checkout_id' => 'cs_fail_123',
            'amount_centavos' => 6000,
            'status' => 'pending',
        ]);

        $payload = json_encode([
            'data' => [
                'attributes' => [
                    'type' => 'payment.failed',
                    'data' => [
                        'id' => 'pay_fail_999',
                        'attributes' => [
                            'metadata' => ['order_id' => (string) $order->id],
                        ],
                    ],
                ],
            ],
        ]);

        $ts = time();
        $sig = hash_hmac('sha256', "{$ts}.{$payload}", 'whsec_test_secret');

        $this->call(
            'POST',
            '/api/webhooks/paymongo',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_PAYMONGO_SIGNATURE' => "t={$ts},te={$sig}",
            ],
            $payload
        )->assertOk();

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'status' => 'failed',
            'paymongo_payment_id' => 'pay_fail_999',
        ]);
        $this->assertDatabaseHas('orders', [
            'id' => $order->id,
            'status' => 'pending',
        ]);
    }

    public function test_object_storage_upload_enforces_rbac_and_uploads_to_cloudinary(): void
    {
        config([
            'services.cloudinary.cloud_name' => 'demo-cloud',
            'services.cloudinary.api_key' => '123456',
            'services.cloudinary.api_secret' => 'secret',
        ]);

        Http::fake([
            'https://api.cloudinary.com/*' => Http::response([
                'secure_url' => 'https://res.cloudinary.com/demo-cloud/image/upload/v1/paddlergo/item.png',
                'public_id' => 'paddlergo/item',
            ], 200),
        ]);

        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);
        $this->postJson('/api/uploads', [
            'file' => UploadedFile::fake()->image('item.png'),
        ])->assertStatus(403);

        $vendor = User::factory()->create(['role' => 'vendor']);
        Sanctum::actingAs($vendor);
        $this->postJson('/api/uploads', [
            'file' => UploadedFile::fake()->image('item.png'),
            'folder' => 'menu-items',
        ])->assertStatus(201)
            ->assertJsonPath('data.provider', 'cloudinary')
            ->assertJsonPath('data.url', 'https://res.cloudinary.com/demo-cloud/image/upload/v1/paddlergo/item.png');
    }

    public function test_profile_psgc_payouts_reports_and_captcha(): void
    {
        $captcha = $this->getJson('/api/captcha')->assertOk();
        $token = $captcha->json('data.captcha_token');
        $question = $captcha->json('data.question');
        preg_match('/What is (\d+) \+ (\d+)\?/', $question, $m);
        $answer = (int) $m[1] + (int) $m[2];

        $this->postJson('/api/register', [
            'name' => 'Captcha User',
            'username' => 'captcha_user1',
            'email' => 'captcha@csu.edu.ph',
            'password' => 'StrongPass1!',
            'password_confirmation' => 'StrongPass1!',
            'captcha_token' => $token,
            'captcha_answer' => $answer,
        ])->assertStatus(201);

        $admin = User::factory()->create(['role' => 'admin']);
        $vendor = User::factory()->create(['role' => 'vendor']);
        $location = $this->createCampusLocation();
        $canteen = $this->createCanteen([
            'vendor_id' => $vendor->id,
            'campus_location_id' => $location->id,
        ]);

        Sanctum::actingAs($vendor);
        $this->patchJson('/api/profile', [
            'psgc_region_code' => '160000000',
            'psgc_region_name' => 'Caraga (Region XIII)',
            'psgc_city_code' => '160202000',
            'psgc_city_name' => 'City of Butuan',
        ])->assertOk()->assertJsonPath('data.psgc_city_name', 'City of Butuan');

        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/reports/summary')->assertOk();

        $payoutRes = $this->postJson('/api/admin/payouts', [
            'canteen_id' => $canteen->id,
            'recipient_user_id' => $vendor->id,
            'payout_type' => 'vendor_sales',
            'amount' => '500.00',
        ])->assertStatus(201);

        $payoutId = $payoutRes->json('data.id');
        $this->patchJson("/api/admin/payouts/{$payoutId}", [
            'reference_number' => 'GCASH-REF-20261217',
        ])->assertOk()->assertJsonPath('data.status', 'paid');

        Sanctum::actingAs($vendor);
        $this->getJson('/api/vendor/payouts')->assertOk()->assertJsonCount(1, 'data.data');
    }
}

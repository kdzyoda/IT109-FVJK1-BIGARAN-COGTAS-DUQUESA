<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class PayMongoService
{
    public function isConfigured(): bool
    {
        return filled(config('services.paymongo.secret_key'));
    }

    /**
     * Create a PayMongo Sandbox Checkout Session for an order.
     *
     * @return array{checkout_id: string, checkout_url: string}
     */
    public function createCheckoutSession(Order $order, array $orderItems, int $deliveryFeeCentavos): array
    {
        $secretKey = (string) config('services.paymongo.secret_key');
        if ($secretKey === '') {
            throw new RuntimeException('PayMongo secret key is not configured.');
        }

        $lineItems = [];
        foreach ($orderItems as $item) {
            $unitCentavos = (int) round(((float) $item['unit_price']) * 100);
            $lineItems[] = [
                'currency' => 'PHP',
                'amount' => $unitCentavos,
                'name' => $item['item_name'],
                'quantity' => (int) $item['quantity'],
            ];
        }

        if ($deliveryFeeCentavos > 0) {
            $lineItems[] = [
                'currency' => 'PHP',
                'amount' => $deliveryFeeCentavos,
                'name' => 'Student Runner Delivery Fee',
                'quantity' => 1,
            ];
        }

        $response = Http::withBasicAuth($secretKey, '')
            ->acceptJson()
            ->post('https://api.paymongo.com/v1/checkout_sessions', [
                'data' => [
                    'attributes' => [
                        'send_email_receipt' => true,
                        'show_description' => true,
                        'show_line_items' => true,
                        'description' => "PaddlerGo Order {$order->order_number}",
                        'reference_number' => $order->order_number,
                        'payment_method_types' => ['gcash', 'paymaya', 'card'],
                        'line_items' => $lineItems,
                        'success_url' => config('services.paymongo.success_url') . "&order_id={$order->id}",
                        'cancel_url' => config('services.paymongo.cancel_url') . "&order_id={$order->id}",
                        'metadata' => [
                            'order_id' => (string) $order->id,
                            'order_number' => $order->order_number,
                        ],
                    ],
                ],
            ]);

        if (! $response->successful()) {
            throw new RuntimeException(
                'PayMongo checkout session creation failed: ' . $response->body()
            );
        }

        $data = $response->json('data');

        return [
            'checkout_id' => (string) ($data['id'] ?? ''),
            'checkout_url' => (string) ($data['attributes']['checkout_url'] ?? ''),
        ];
    }

    /**
     * Retrieve a PayMongo Checkout Session to verify payment status.
     *
     * @return array{paid: bool, payment_id: string|null, payment_method: string|null}
     */
    public function fetchCheckoutSession(string $checkoutId): array
    {
        $secretKey = (string) config('services.paymongo.secret_key');
        if ($secretKey === '') {
            throw new RuntimeException('PayMongo secret key is not configured.');
        }

        $response = Http::withBasicAuth($secretKey, '')
            ->acceptJson()
            ->get("https://api.paymongo.com/v1/checkout_sessions/{$checkoutId}");

        if (! $response->successful()) {
            throw new RuntimeException('Failed to fetch PayMongo checkout session: ' . $response->body());
        }

        $attributes = $response->json('data.attributes', []);
        $payments = $attributes['payments'] ?? [];
        $firstPayment = is_array($payments) && count($payments) > 0 ? $payments[0] : null;
        $paidStatus = ($attributes['payment_intent']['attributes']['status'] ?? null) === 'succeeded'
            || (($firstPayment['attributes']['status'] ?? null) === 'paid')
            || count($payments) > 0;

        return [
            'paid' => $paidStatus,
            'payment_id' => $firstPayment['id'] ?? null,
            'payment_method' => $attributes['payment_method_used']
                ?? ($firstPayment['attributes']['source']['type'] ?? 'gcash'),
        ];
    }

    /**
     * Verify PayMongo webhook HMAC signature header.
     */
    public function verifyWebhookSignature(string $payload, ?string $signatureHeader): bool
    {
        $secret = (string) config('services.paymongo.webhook_secret');
        if ($secret === '') {
            return ! app()->isProduction();
        }

        if (! $signatureHeader) {
            return false;
        }

        $parts = [];
        foreach (explode(',', $signatureHeader) as $segment) {
            $kv = explode('=', trim($segment), 2);
            if (count($kv) === 2) {
                $parts[$kv[0]] = $kv[1];
            }
        }

        $timestamp = $parts['t'] ?? null;
        $signature = $parts['te'] ?? $parts['li'] ?? null;
        if (! $timestamp || ! $signature) {
            return false;
        }

        $computed = hash_hmac('sha256', "{$timestamp}.{$payload}", $secret);

        return hash_equals($computed, $signature);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\OrderStatusMail;
use App\Models\Order;
use App\Models\Payment;
use App\Services\PayMongoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class PayMongoWebhookController extends Controller
{
    public function handle(Request $request, PayMongoService $payMongo): JsonResponse
    {
        $rawPayload = $request->getContent();
        $signature = $request->header('Paymongo-Signature');

        if (! $payMongo->verifyWebhookSignature($rawPayload, $signature)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid webhook signature.',
            ], 401);
        }

        $eventType = (string) $request->input('data.attributes.type', '');
        if (! in_array($eventType, ['checkout_session.payment.paid', 'payment.paid', 'payment.failed'], true)) {
            return response()->json(['success' => true, 'message' => 'Event ignored.']);
        }

        $resource = $request->input('data.attributes.data', []);
        $checkoutId = (string) ($resource['id'] ?? '');
        $paymentId = (string) ($resource['attributes']['payments'][0]['id'] ?? $resource['id'] ?? '');
        $paymentMethod = (string) ($resource['attributes']['payment_method_used']
            ?? $resource['attributes']['source']['type']
            ?? 'gcash');
        $metadataOrderId = $resource['attributes']['metadata']['order_id'] ?? null;

        if ($eventType === 'payment.failed') {
            DB::transaction(function () use ($checkoutId, $paymentId, $metadataOrderId) {
                $payment = Payment::query()
                    ->when($checkoutId !== '', fn ($q) => $q->where('paymongo_checkout_id', $checkoutId))
                    ->when($checkoutId === '' && $metadataOrderId, fn ($q) => $q->where('order_id', $metadataOrderId))
                    ->lockForUpdate()
                    ->first();

                if (! $payment && $metadataOrderId) {
                    $payment = Payment::where('order_id', $metadataOrderId)->lockForUpdate()->first();
                }

                if ($payment && $payment->status !== 'paid') {
                    $payment->update([
                        'status' => 'failed',
                        'paymongo_payment_id' => $paymentId ?: $payment->paymongo_payment_id,
                    ]);

                    $order = Order::whereKey($payment->order_id)->first();
                    if ($order) {
                        $order->statusHistory()->create([
                            'changed_by' => $order->customer_id,
                            'previous_status' => $order->status,
                            'new_status' => $order->status,
                            'remarks' => 'Payment failed on PayMongo.',
                        ]);
                    }
                }
            }, 3);

            return response()->json([
                'success' => true,
                'message' => 'Payment failure recorded.',
            ]);
        }

        $order = DB::transaction(function () use ($checkoutId, $paymentId, $paymentMethod, $metadataOrderId) {
            $payment = Payment::query()
                ->when($checkoutId !== '', fn ($q) => $q->where('paymongo_checkout_id', $checkoutId))
                ->when($checkoutId === '' && $metadataOrderId, fn ($q) => $q->where('order_id', $metadataOrderId))
                ->lockForUpdate()
                ->first();

            if (! $payment) {
                return null;
            }

            if ($payment->status === 'paid') {
                return $payment->order;
            }

            $payment->update([
                'status' => 'paid',
                'paymongo_payment_id' => $paymentId ?: $payment->paymongo_payment_id,
                'payment_method' => $paymentMethod ?: $payment->payment_method,
                'paid_at' => now(),
            ]);

            $order = Order::whereKey($payment->order_id)->lockForUpdate()->first();
            if ($order && $order->status === 'pending') {
                $order->update(['status' => 'paid']);
                $order->statusHistory()->create([
                    'changed_by' => $order->customer_id,
                    'previous_status' => 'pending',
                    'new_status' => 'paid',
                    'remarks' => 'Payment confirmed via PayMongo webhook.',
                ]);
            }

            return $order?->load(['customer', 'canteen']);
        }, 3);

        if ($order) {
            $version = (int) Cache::get('delivery:jobs:version', 1);
            Cache::forever('delivery:jobs:version', $version + 1);
            try {
                if ($order->customer?->email) {
                    Mail::to($order->customer->email)->send(new OrderStatusMail($order, 'Payment Confirmed'));
                }
            } catch (\Throwable $e) {
                Log::warning('SMTP notification failed after PayMongo webhook.', ['error' => $e->getMessage()]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Webhook processed.',
        ]);
    }
}

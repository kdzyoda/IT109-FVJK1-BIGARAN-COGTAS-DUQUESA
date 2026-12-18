<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Mail\OrderStatusMail;
use App\Models\Cart;
use App\Models\Canteen;
use App\Models\CampusLocation;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\PayMongoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{

    private function toCentavos(string $price): int
    {
        if (!preg_match('/^\d+(?:\.\d{1,2})?$/D', $price)) {
            return 0;
        }

        $parts = explode('.', $price, 2);
        return ((int) $parts[0] * 100)
            + (int) str_pad($parts[1] ?? '', 2, '0');
    }

    private function formatMoney(int $centavos): string
    {
        return intdiv($centavos, 100)
            . '.'
            . str_pad(
                (string) ($centavos % 100),
                2,
                '0',
                STR_PAD_LEFT
            );
    }

    private function orderDetails(Order $order): Order
    {
        return $order->load([
            'items',
            'canteen:id,name,status',
            'customer:id,name,username,email',
            'campusLocation',
            'statusHistory',
            'payment',
        ]);
    }

    private function accessibleOrders(Request $request)
    {
        $user = $request->user();
        return match ($user->role) {
            'admin' => Order::query(),
            'customer' => Order::where(
                'customer_id',
                $user->id
            ),
            'vendor' => Order::whereHas(
                'canteen',
                fn ($query) => $query->where(
                    'vendor_id',
                    $user->id
                )
            ),
            default => abort(403, 'Unauthorized access.'),
        };
    }

    public function index(Request $request)
    {
        $validated = $request->validate([
            'status' => [
                'sometimes',
                Rule::in([
                    'pending',
                    'paid',
                    'accepted',
                    'preparing',
                    'ready_for_pickup',
                    'out_for_delivery',
                    'delivered',
                    'cancelled',
                    'rejected',
                ]),
            ],
        ]);
        $orders = $this->accessibleOrders($request)
            ->with([
                'canteen:id,name',
                'customer:id,name,username,email',
                'items',
                'deliveryJob.deliveryperson:id,name',
            ])
            ->withCount('items')
            ->when(
                isset($validated['status']),
                fn ($query) => $query->where(
                    'status',
                    $validated['status']
                )
            )
            ->latest('id')
            ->paginate(15);
        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }

    public function show(Request $request, int $order)
    {
        $record = $this->accessibleOrders($request)
            ->findOrFail($order);
        return response()->json([
            'success' => true,
            'data' => $this->orderDetails($record),
        ]);
    }

    public function checkout(Request $request)
    {
        abort_unless(
            $request->user()->role === 'customer',
            403,
            'Only customers can place orders.'
        );

        $validated = $request->validate([
            'user_address_id' => [
                'required',
                'integer',
                'min:1',
            ],
            'customer_notes' => [
                'nullable',
                'string',
                'max:2000',
            ],
        ]);
        $order = DB::transaction(function () use (
            $request,
            $validated
        ) {
            $customer = User::whereKey($request->user()->id)
                ->lockForUpdate()
                ->firstOrFail();
            $address = $customer->addresses()
                ->findOrFail($validated['user_address_id']);
            $location = CampusLocation::whereKey(
                $address->campus_location_id
            )->lockForUpdate()->firstOrFail();
            if (!$location->is_active) {
                throw ValidationException::withMessages([
                    'user_address_id' => [
                        'The selected campus location is inactive.',
                    ],
                ]);
            }
            $cart = Cart::where('customer_id', $customer->id)
                ->lockForUpdate()
                ->first();
            if (!$cart || !$cart->canteen_id) {
                throw ValidationException::withMessages([
                    'cart' => ['Your shopping cart is empty.'],
                ]);
            }
            $cartItems = $cart->items()
                ->orderBy('menu_item_id')
                ->lockForUpdate()
                ->get();
            if ($cartItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => ['Your shopping cart is empty.'],
                ]);
            }
            $canteen = Canteen::whereKey($cart->canteen_id)
                ->lockForUpdate()
                ->firstOrFail();
            if ($canteen->status !== 'active') {
                throw ValidationException::withMessages([
                    'cart' => ['This canteen is unavailable.'],
                ]);
            }
            $subtotal = 0;
            $orderItems = [];
            foreach ($cartItems as $cartItem) {
                $menuItem = MenuItem::whereKey(
                    $cartItem->menu_item_id
                )->lockForUpdate()->firstOrFail();
                if (
                    (int) $menuItem->canteen_id !==
                        (int) $canteen->id ||
                    $menuItem->availability_status !== 'available'
                ) {
                    throw ValidationException::withMessages([
                        'cart' => [
                            $menuItem->name . ' is unavailable.',
                        ],
                    ]);
                }
                if ($menuItem->category_id !== null) {
                    $category = MenuCategory::whereKey(
                        $menuItem->category_id
                    )->lockForUpdate()->first();
                    if (
                        !$category ||
                        !$category->is_active ||
                        (int) $category->canteen_id !==
                            (int) $canteen->id
                    ) {
                        throw ValidationException::withMessages([
                            'cart' => [
                                $menuItem->name . ' is unavailable.',
                            ],
                        ]);
                    }
                }
                if (
                    $cartItem->quantity < 1 ||
                    $cartItem->quantity > 99
                ) {
                    throw ValidationException::withMessages([
                        'cart' => ['Invalid item quantity.'],
                    ]);
                }
                $unitPrice = $this->toCentavos((string) $menuItem->price);

                if ($unitPrice <= 0) {
                    throw ValidationException::withMessages([
                        'cart' => [$menuItem->name . ' has an invalid price.'],
                    ]);
                }

                $lineTotal = $unitPrice * $cartItem->quantity;

                $subtotal += $lineTotal;
                $orderItems[] = [
                    'menu_item_id' => $menuItem->id,
                    'item_name' => $menuItem->name,
                    'unit_price' => $this->formatMoney($unitPrice),
                    'quantity' => $cartItem->quantity,
                    'subtotal' => $this->formatMoney($lineTotal),
                ];
            }
            // Runner service fee in centavos (P5.00 - P10.00, default P10.00).
            $deliveryFee = (int) config('services.paddlergo.delivery_fee_centavos', 1000);
            $total = $subtotal + $deliveryFee;
            if ($total > 999999999999) {
                throw ValidationException::withMessages([
                    'cart' => ['Order total exceeds the allowed limit.'],
                ]);
            }
            $order = Order::create([
                'order_number' => 'PG-' . Str::ulid(),
                'customer_id' => $customer->id,
                'canteen_id' => $canteen->id,
                'user_address_id' => $address->id,
                'campus_location_id' => $location->id,
                'recipient_name' => $address->recipient_name,
                'contact_number' => $address->contact_number,
                'delivery_address' => $location->name
                    . ' - ' . $address->address_details,
                'delivery_instructions' =>
                    $address->delivery_instructions,
                'subtotal' => $this->formatMoney($subtotal),
                'delivery_fee' => $this->formatMoney($deliveryFee),
                'total_amount' => $this->formatMoney($total),
                'status' => 'pending',
                'customer_notes' =>
                    $validated['customer_notes'] ?? null,
                'placed_at' => now(),
            ]);
            $order->items()->createMany($orderItems);
            $order->statusHistory()->create([
                'changed_by' => $customer->id,
                'previous_status' => null,
                'new_status' => 'pending',
                'remarks' => 'Order placed by customer.',
            ]);
            $cart->items()->delete();
            $cart->update([
                'canteen_id' => null,
            ]);
            return [$this->orderDetails($order), $orderItems, $total];
        }, 3);

        [$order, $orderItems, $totalCentavos] = $order;
        $checkoutUrl = null;
        $payMongo = app(PayMongoService::class);

        if ($payMongo->isConfigured()) {
            $session = $payMongo->createCheckoutSession(
                $order,
                $orderItems,
                (int) round(((float) $order->delivery_fee) * 100)
            );
            $checkoutUrl = $session['checkout_url'];

            Payment::create([
                'order_id' => $order->id,
                'provider' => 'paymongo',
                'paymongo_checkout_id' => $session['checkout_id'],
                'amount_centavos' => $totalCentavos,
                'status' => 'pending',
                'checkout_url' => $checkoutUrl,
            ]);
            $order->load('payment');
        }

        return response()->json([
            'success' => true,
            'message' => 'Order placed successfully.',
            'checkout_url' => $checkoutUrl,
            'data' => $order,
        ], 201);
    }

    public function verifyPayment(Request $request, int $order, PayMongoService $payMongo)
    {
        abort_unless(
            $request->user()->role === 'customer',
            403,
            'Only customers can verify order payments.'
        );

        $record = Order::where('customer_id', $request->user()->id)
            ->with('payment')
            ->findOrFail($order);

        if ($record->status === 'paid' || $record->payment?->status === 'paid') {
            return response()->json([
                'success' => true,
                'message' => 'Order payment is already confirmed.',
                'data' => $this->orderDetails($record),
            ]);
        }

        if (! $record->payment || ! $payMongo->isConfigured()) {
            return response()->json([
                'success' => false,
                'message' => 'No PayMongo checkout session found for this order.',
            ], 422);
        }

        $session = $payMongo->fetchCheckoutSession($record->payment->paymongo_checkout_id);

        if (! $session['paid']) {
            return response()->json([
                'success' => false,
                'message' => 'Payment is not yet completed on PayMongo.',
                'data' => $this->orderDetails($record),
            ], 402);
        }

        $updated = DB::transaction(function () use ($record, $session, $request) {
            $lockedOrder = Order::whereKey($record->id)->lockForUpdate()->firstOrFail();
            $lockedOrder->payment()->update([
                'status' => 'paid',
                'paymongo_payment_id' => $session['payment_id'] ?? $lockedOrder->payment?->paymongo_payment_id,
                'payment_method' => $session['payment_method'] ?? 'gcash',
                'paid_at' => now(),
            ]);

            if ($lockedOrder->status === 'pending') {
                $lockedOrder->update(['status' => 'paid']);
                $lockedOrder->statusHistory()->create([
                    'changed_by' => $request->user()->id,
                    'previous_status' => 'pending',
                    'new_status' => 'paid',
                    'remarks' => 'Payment verified via PayMongo Checkout Session.',
                ]);
            }

            return $this->orderDetails($lockedOrder->fresh());
        }, 3);

        try {
            if ($updated->customer?->email) {
                Mail::to($updated->customer->email)->send(new OrderStatusMail($updated, 'Payment Confirmed'));
            }
        } catch (\Throwable $e) {
            Log::warning('SMTP notification failed on verifyPayment.', ['error' => $e->getMessage()]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Payment verified successfully.',
            'data' => $updated,
        ]);
    }

    public function cancel(Request $request, int $order)
    {
        abort_unless(
            $request->user()->role === 'customer',
            403,
            'Only customers can cancel orders.'
        );

        $validated = $request->validate([
            'reason' => [
                'required',
                'string',
                'max:2000',
            ],
        ]);
        $record = DB::transaction(function () use (
            $request,
            $order,
            $validated
        ) {
            $record = Order::where(
                'customer_id',
                $request->user()->id
            )->whereKey($order)
                ->lockForUpdate()
                ->firstOrFail();
            if ($record->status !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => [
                        'Only pending orders can be cancelled.',
                    ],
                ]);
            }
            $record->update([
                'status' => 'cancelled',
                'cancellation_reason' => $validated['reason'],
                'cancelled_at' => now(),
            ]);
            $record->statusHistory()->create([
                'changed_by' => $request->user()->id,
                'previous_status' => 'pending',
                'new_status' => 'cancelled',
                'remarks' => $validated['reason'],
            ]);
            return $this->orderDetails($record);
        }, 3);
        return response()->json([
            'success' => true,
            'message' => 'Order cancelled successfully.',
            'data' => $record,
        ]);
    }

    public function updateStatus(Request $request, int $order)
    {
        abort_unless(
            $request->user()->role === 'vendor',
            403,
            'Only vendors can update order preparation status.'
        );

        $validated = $request->validate([
            'status' => [
                'required',
                Rule::in([
                    'accepted',
                    'preparing',
                    'ready_for_pickup',
                    'rejected',
                ]),
            ],
            'remarks' => [
                'required_if:status,rejected',
                'nullable',
                'string',
                'max:2000',
            ],
        ]);
        $record = DB::transaction(function () use (
            $request,
            $order,
            $validated
        ) {
            $record = $this->accessibleOrders($request)
                ->whereKey($order)
                ->lockForUpdate()
                ->firstOrFail();
            $previousStatus = $record->status;
            $newStatus = $validated['status'];
            $allowedTransitions = [
                'pending' => ['accepted', 'rejected'],
                'paid' => ['accepted', 'preparing', 'rejected'],
                'accepted' => ['preparing'],
                'preparing' => ['ready_for_pickup'],
            ];
            if (!in_array(
                $newStatus,
                $allowedTransitions[$previousStatus] ?? [],
                true
            )) {
                throw ValidationException::withMessages([
                    'status' => [
                        'Invalid order status transition.',
                    ],
                ]);
            }
            $updates = ['status' => $newStatus];
            if ($newStatus === 'accepted') {
                $updates['accepted_at'] = now();
            }
            if ($newStatus === 'rejected') {
                $updates['cancellation_reason'] =
                    $validated['remarks'];
            }
            $record->update($updates);

            if ($newStatus === 'ready_for_pickup') {
                $record->deliveryJob()->firstOrCreate([], [
                    'status' => 'available',
                ]);
                $version = (int) Cache::get('delivery:jobs:version', 1);
                Cache::forever('delivery:jobs:version', $version + 1);
            }

            $record->statusHistory()->create([
                'changed_by' => $request->user()->id,
                'previous_status' => $previousStatus,
                'new_status' => $newStatus,
                'remarks' => $validated['remarks'] ?? null,
            ]);
            return $this->orderDetails($record);
        }, 3);

        try {
            if ($record->customer?->email) {
                Mail::to($record->customer->email)->send(new OrderStatusMail($record, 'Order ' . str_replace('_', ' ', ucfirst($record->status))));
            }
        } catch (\Throwable $e) {
            Log::warning('SMTP notification failed on status update.', ['error' => $e->getMessage()]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully.',
            'data' => $record,
        ]);
    }
}


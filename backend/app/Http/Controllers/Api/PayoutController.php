<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DeliveryJob;
use App\Models\Order;
use App\Models\Payout;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PayoutController extends Controller
{
    public function summary(): JsonResponse
    {
        $totalOrders = Order::count();
        $deliveredOrders = Order::where('status', 'delivered')->count();
        $grossFoodSales = (float) Order::whereIn('status', ['paid', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered'])->sum('subtotal');
        $totalDeliveryFees = (float) Order::where('status', 'delivered')->sum('delivery_fee');

        $totalJobs = DeliveryJob::count();
        $completedJobs = DeliveryJob::where('status', 'delivered')->count();
        $completionRate = $totalJobs > 0 ? round(($completedJobs / $totalJobs) * 100, 2) : 0.0;

        return response()->json([
            'success' => true,
            'data' => [
                'total_orders' => $totalOrders,
                'delivered_orders' => $deliveredOrders,
                'gross_food_sales' => number_format($grossFoodSales, 2, '.', ''),
                'total_delivery_fees' => number_format($totalDeliveryFees, 2, '.', ''),
                'runner_completion_rate_percent' => $completionRate,
                'pending_payouts_total' => number_format((float) Payout::where('status', 'pending')->sum('amount'), 2, '.', ''),
                'paid_payouts_total' => number_format((float) Payout::where('status', 'paid')->sum('amount'), 2, '.', ''),
            ],
        ]);
    }

    public function index(): JsonResponse
    {
        $payouts = Payout::with([
            'canteen:id,name',
            'recipient:id,name,username,role',
            'processor:id,name',
        ])->latest()->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $payouts,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'canteen_id' => ['nullable', 'integer', 'exists:canteens,id'],
            'recipient_user_id' => ['required', 'integer', 'exists:users,id'],
            'payout_type' => ['required', Rule::in(['vendor_sales', 'runner_fee'])],
            'amount' => ['required', 'numeric', 'min:1', 'max:99999999.99', 'decimal:0,2'],
            'remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $payout = Payout::create([
            'canteen_id' => $validated['canteen_id'] ?? null,
            'recipient_user_id' => $validated['recipient_user_id'],
            'payout_type' => $validated['payout_type'],
            'amount' => $validated['amount'],
            'status' => 'pending',
            'remarks' => $validated['remarks'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payout record created.',
            'data' => $payout->load(['canteen:id,name', 'recipient:id,name,username,role']),
        ], 201);
    }

    public function markPaid(Request $request, Payout $payout): JsonResponse
    {
        if ($payout->status === 'paid') {
            return response()->json([
                'success' => false,
                'message' => 'Payout is already marked as paid.',
            ], 409);
        }

        $validated = $request->validate([
            'reference_number' => ['required', 'string', 'regex:/^[A-Za-z0-9\-_]{4,100}$/'],
            'remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $payout->update([
            'status' => 'paid',
            'reference_number' => $validated['reference_number'],
            'remarks' => $validated['remarks'] ?? $payout->remarks,
            'processed_by' => $request->user()->id,
            'paid_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payout marked as paid.',
            'data' => $payout->fresh()->load(['canteen:id,name', 'recipient:id,name,username,role', 'processor:id,name']),
        ]);
    }

    public function vendorPayouts(Request $request): JsonResponse
    {
        $payouts = Payout::where('recipient_user_id', $request->user()->id)
            ->with('canteen:id,name')
            ->latest()
            ->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $payouts,
        ]);
    }

    public function runnerPayouts(Request $request): JsonResponse
    {
        $payouts = Payout::where('recipient_user_id', $request->user()->id)
            ->latest()
            ->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $payouts,
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $request->user()->only([
                'id',
                'name',
                'username',
                'email',
                'role',
                'is_active',
                'psgc_region_code',
                'psgc_region_name',
                'psgc_province_code',
                'psgc_province_name',
                'psgc_city_code',
                'psgc_city_name',
                'psgc_barangay_code',
                'psgc_barangay_name',
            ]),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'psgc_region_code' => ['sometimes', 'nullable', 'string', 'regex:/^[0-9]{9,10}$/'],
            'psgc_region_name' => ['sometimes', 'nullable', 'string', 'max:120'],
            'psgc_province_code' => ['sometimes', 'nullable', 'string', 'regex:/^[0-9]{9,10}$/'],
            'psgc_province_name' => ['sometimes', 'nullable', 'string', 'max:120'],
            'psgc_city_code' => ['sometimes', 'nullable', 'string', 'regex:/^[0-9]{9,10}$/'],
            'psgc_city_name' => ['sometimes', 'nullable', 'string', 'max:120'],
            'psgc_barangay_code' => ['sometimes', 'nullable', 'string', 'regex:/^[0-9]{9,10}$/'],
            'psgc_barangay_name' => ['sometimes', 'nullable', 'string', 'max:120'],
        ]);

        $user = $request->user();
        $user->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'data' => $user->fresh()->only([
                'id',
                'name',
                'username',
                'email',
                'role',
                'is_active',
                'psgc_region_code',
                'psgc_region_name',
                'psgc_province_code',
                'psgc_province_name',
                'psgc_city_code',
                'psgc_city_name',
                'psgc_barangay_code',
                'psgc_barangay_name',
            ]),
        ]);
    }

    public function deactivate(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->update(['is_active' => false]);
        $user->tokens()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Account deactivated successfully.',
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CampusLocation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

class CampusLocationController extends Controller
{
    public function index(): JsonResponse
    {
        $version = (int) Cache::get('campus_locations:version', 1);
        $locations = Cache::remember("campus_locations:active:v{$version}", now()->addMinutes(10), function () {
            return CampusLocation::where('is_active', true)
                ->orderBy('location_type')
                ->orderBy('name')
                ->get();
        });

        return response()->json([
            'success' => true,
            'data' => $locations,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'parent_location_id' => ['nullable', 'integer', 'exists:campus_locations,id'],
            'name' => ['required', 'string', 'max:120'],
            'location_type' => ['required', Rule::in(['campus', 'building', 'landmark', 'room'])],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $location = CampusLocation::create($validated);

        $version = (int) Cache::get('campus_locations:version', 1);
        Cache::forever('campus_locations:version', $version + 1);

        return response()->json([
            'success' => true,
            'message' => 'Campus location created successfully.',
            'data' => $location,
        ], 201);
    }
}

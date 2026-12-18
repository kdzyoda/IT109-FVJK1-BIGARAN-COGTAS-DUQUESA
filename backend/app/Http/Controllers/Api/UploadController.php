<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ObjectStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class UploadController extends Controller
{
    public function store(Request $request, ObjectStorageService $storage): JsonResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'folder' => ['sometimes', 'string', 'regex:/^[a-z0-9_-]{2,40}$/'],
        ]);

        try {
            $result = $storage->uploadImage(
                $request->file('file'),
                $validated['folder'] ?? 'paddlergo'
            );

            return response()->json([
                'success' => true,
                'message' => 'File uploaded to Object Storage.',
                'data' => $result,
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 503);
        }
    }
}

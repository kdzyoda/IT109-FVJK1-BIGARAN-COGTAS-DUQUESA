<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class ObjectStorageService
{
    /**
     * Upload an image to Cloudinary or Supabase Storage.
     *
     * @return array{url: string, object_key: string, provider: string}
     */
    public function uploadImage(UploadedFile $file, string $folder = 'paddlergo'): array
    {
        if (filled(config('services.cloudinary.cloud_name')) && filled(config('services.cloudinary.api_key')) && filled(config('services.cloudinary.api_secret'))) {
            return $this->uploadToCloudinary($file, $folder);
        }

        if (filled(config('services.supabase_storage.url')) && filled(config('services.supabase_storage.service_key'))) {
            return $this->uploadToSupabase($file, $folder);
        }

        throw new RuntimeException('Object Storage is not configured. Set Cloudinary or Supabase Storage credentials in .env.');
    }

    private function uploadToCloudinary(UploadedFile $file, string $folder): array
    {
        $cloudName = (string) config('services.cloudinary.cloud_name');
        $apiKey = (string) config('services.cloudinary.api_key');
        $apiSecret = (string) config('services.cloudinary.api_secret');
        $timestamp = time();

        $paramsToSign = "folder={$folder}&timestamp={$timestamp}{$apiSecret}";
        $signature = sha1($paramsToSign);

        $response = Http::attach(
            'file',
            file_get_contents($file->getRealPath()),
            $file->getClientOriginalName()
        )->post("https://api.cloudinary.com/v1_1/{$cloudName}/image/upload", [
            'api_key' => $apiKey,
            'timestamp' => $timestamp,
            'folder' => $folder,
            'signature' => $signature,
        ]);

        if (! $response->successful()) {
            throw new RuntimeException('Cloudinary upload failed: ' . $response->body());
        }

        return [
            'url' => (string) $response->json('secure_url'),
            'object_key' => (string) $response->json('public_id'),
            'provider' => 'cloudinary',
        ];
    }

    private function uploadToSupabase(UploadedFile $file, string $folder): array
    {
        $baseUrl = rtrim((string) config('services.supabase_storage.url'), '/');
        $serviceKey = (string) config('services.supabase_storage.service_key');
        $bucket = (string) config('services.supabase_storage.bucket', 'paddlergo-media');
        $extension = $file->getClientOriginalExtension() ?: 'jpg';
        $objectKey = trim($folder, '/') . '/' . Str::uuid() . '.' . $extension;

        $response = Http::withHeaders([
            'Authorization' => "Bearer {$serviceKey}",
            'apikey' => $serviceKey,
            'Content-Type' => $file->getMimeType() ?: 'image/jpeg',
            'x-upsert' => 'true',
        ])->withBody(
            file_get_contents($file->getRealPath()),
            $file->getMimeType() ?: 'image/jpeg'
        )->post("{$baseUrl}/storage/v1/object/{$bucket}/{$objectKey}");

        if (! $response->successful()) {
            throw new RuntimeException('Supabase Storage upload failed: ' . $response->body());
        }

        return [
            'url' => "{$baseUrl}/storage/v1/object/public/{$bucket}/{$objectKey}",
            'object_key' => $objectKey,
            'provider' => 'supabase',
        ];
    }
}

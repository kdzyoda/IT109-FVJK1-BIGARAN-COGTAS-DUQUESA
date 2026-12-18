<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Crypt;

class CaptchaController extends Controller
{
    public function generate(): JsonResponse
    {
        $a = random_int(1, 15);
        $b = random_int(1, 15);
        $payload = json_encode([
            'answer' => $a + $b,
            'expires_at' => now()->addMinutes(10)->timestamp,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'question' => "What is {$a} + {$b}?",
                'captcha_token' => Crypt::encryptString($payload),
            ],
        ]);
    }

    public static function verify(?string $token, mixed $answer): bool
    {
        if (! $token || $answer === null || $answer === '') {
            return false;
        }

        try {
            $decoded = json_decode(Crypt::decryptString($token), true);
            if (! is_array($decoded)) {
                return false;
            }
            if (($decoded['expires_at'] ?? 0) < now()->timestamp) {
                return false;
            }

            return (int) $decoded['answer'] === (int) $answer;
        } catch (\Throwable) {
            return false;
        }
    }
}

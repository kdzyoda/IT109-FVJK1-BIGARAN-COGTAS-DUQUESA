<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\GoogleIdTokenVerifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    /**
     * Register a new PaddlerGo customer.
     */
    public function register(Request $request)
    {
        // 1. Validate registration information
        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
            ],

            'username' => [
                'required',
                'string',
                'min:5',
                'max:30',
                function ($attribute, $value, $fail) {
                    if (! preg_match('/\A[A-Za-z0-9_]{5,30}\z/', $value)) {
                        $fail('Username must contain only letters, numbers, and underscores, with 5 to 30 characters.');
                    }
                },
                'unique:users,username',
            ],

            'email' => [
                'required',
                'email',
                'max:255',
                'unique:users,email',
            ],

            'password' => [
                'required',
                'string',
                'confirmed',
                'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/',
            ],
            'captcha_token' => ['sometimes', 'nullable', 'string'],
            'captcha_answer' => ['sometimes', 'nullable', 'integer'],
        ]);

        if ($request->has('captcha_token') || filter_var(env('CAPTCHA_REQUIRED', false), FILTER_VALIDATE_BOOLEAN)) {
            if (! CaptchaController::verify($request->input('captcha_token'), $request->input('captcha_answer'))) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid or expired CAPTCHA answer.',
                ], 422);
            }
        }

        // 2. Create user using only mass-assignable attributes.
        $user = new User([
            'name' => $validated['name'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        // Assign the role explicitly on the server.
        $user->role = 'customer';

        $user->save();

        // 3. Generate Sanctum authentication token
        $token = $user->createToken('paddlergo-api')->plainTextToken;

        // 4. Return successful registration response
        return response()->json([
            'success' => true,
            'message' => 'Registration successful! Welcome to PaddlerGo.',

            'user' => $user->only([
                'id',
                'name',
                'username',
                'email',
                'role',
            ]),

            'token' => $token,

        ], 201);
    }

    /**
     * Authenticate an existing PaddlerGo user.
     */
    public function login(Request $request)
    {
        // 1. Validate login credentials
        $validated = $request->validate([
            'login' => [
                'required',
                'string',
                'max:255',
            ],

            'password' => [
                'required',
                'string',
                'max:255',
            ],
            'captcha_token' => ['sometimes', 'nullable', 'string'],
            'captcha_answer' => ['sometimes', 'nullable', 'integer'],
        ]);

        if ($request->has('captcha_token') || filter_var(env('CAPTCHA_REQUIRED', false), FILTER_VALIDATE_BOOLEAN)) {
            if (! CaptchaController::verify($request->input('captcha_token'), $request->input('captcha_answer'))) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid or expired CAPTCHA answer.',
                ], 422);
            }
        }

        // 2. Find user using username OR email
        $user = User::where('username', $validated['login'])
            ->orWhere('email', $validated['login'])
            ->first();

        // 3. Verify account and password
        if (! $user || ! Hash::check(
            $validated['password'],
            $user->password
        )) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid login credentials.',
            ], 401);
        }

        if ($user->is_active === false) {
            return response()->json([
                'success' => false,
                'message' => 'This account has been deactivated.',
            ], 403);
        }

        // 4. Generate Sanctum authentication token
        $token = $user->createToken('paddlergo-api')->plainTextToken;

        // 5. Return authenticated user information
        return response()->json([
            'success' => true,
            'message' => 'Login successful! Welcome back to PaddlerGo.',

            'user' => $user->only([
                'id',
                'name',
                'username',
                'email',
                'role',
            ]),

            'token_type' => 'Bearer',
            'token' => $token,

        ], 200);
    }

    /**
     * Authenticate a PaddlerGo user with a verified Google Identity Services ID token.
     */
    public function google(Request $request, GoogleIdTokenVerifier $verifier): JsonResponse
    {
        $validated = $request->validate([
            'id_token' => ['required', 'string', 'max:8192'],
        ]);

        $clientId = config('services.google.client_id');

        if (! is_string($clientId) || trim($clientId) === '') {
            return response()->json([
                'success' => false,
                'message' => 'Google sign-in is not configured.',
            ], 503);
        }

        $claims = $verifier->verify($validated['id_token'], $clientId);

        if ($claims === null) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid Google ID token.',
            ], 401);
        }

        $emailClaim = $claims['email'] ?? null;
        $email = is_string($emailClaim) ? Str::lower(trim($emailClaim)) : '';

        if (($claims['email_verified'] ?? false) !== true || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            return response()->json([
                'success' => false,
                'message' => 'A verified Google email address is required.',
            ], 401);
        }

        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();

        if ($user === null) {
            $nameClaim = $claims['name'] ?? null;
            $name = is_string($nameClaim) && trim($nameClaim) !== ''
                ? Str::limit(trim($nameClaim), 255, '')
                : Str::before($email, '@');

            $user = new User([
                'name' => $name,
                'username' => $this->googleUsername($email),
                'email' => $email,
                'password' => Hash::make(Str::random(40)),
            ]);
            $user->role = 'customer';
        }

        if ($user->email_verified_at === null) {
            $user->email_verified_at = now();
        }

        $user->save();

        $token = $user->createToken('paddlergo-api')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Google sign-in successful.',
            'user' => $user->only([
                'id',
                'name',
                'username',
                'email',
                'role',
            ]),
            'token_type' => 'Bearer',
            'token' => $token,
        ]);
    }

    private function googleUsername(string $email): string
    {
        $localPart = Str::before($email, '@');
        $safeLocalPart = preg_replace('/[^a-z0-9_]+/', '_', Str::lower($localPart)) ?? '';
        $safeLocalPart = trim($safeLocalPart, '_');
        $base = 'google_'.($safeLocalPart !== '' ? $safeLocalPart : 'user');
        $username = substr($base, 0, 30);
        $suffixNumber = 1;

        while (User::query()->where('username', $username)->exists()) {
            $suffix = '_'.$suffixNumber;
            $username = substr($base, 0, 30 - strlen($suffix)).$suffix;
            $suffixNumber++;
        }

        return $username;
    }

    /**
     * Logout the authenticated PaddlerGo user.
     */
    public function logout(Request $request)
    {
        // Retrieve the currently authenticated token
        $token = $request->user()->currentAccessToken();

        // Revoke only the current Sanctum personal access token
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'Logout successful. Your access token has been revoked.',
        ], 200);
    }
}

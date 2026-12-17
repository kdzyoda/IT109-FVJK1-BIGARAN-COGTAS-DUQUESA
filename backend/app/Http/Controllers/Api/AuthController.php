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
    public function register(Request $request): JsonResponse
    {
        // 1. Validate registration information.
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
                        $fail(
                            'Username must contain only letters, numbers, and underscores, with 5 to 30 characters.'
                        );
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

        // Assign the default role explicitly on the server.
        $user->role = 'customer';

        // Regular registration does not require a Google identifier.
        $user->save();

        // 3. Generate Sanctum authentication token.
        $token = $user
            ->createToken('paddlergo-api')
            ->plainTextToken;

        // 4. Return successful registration response.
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
    public function login(Request $request): JsonResponse
    {
        // 1. Validate login credentials.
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

        // 2. Find user using username OR email.
        $user = User::where('username', $validated['login'])
            ->orWhere('email', $validated['login'])
            ->first();

        // 3. Verify account and password.
        if (! $user || ! Hash::check(
            $validated['password'],
            $user->password
        )) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid login credentials.',
            ], 401);
        }

        // Prevent deactivated accounts from logging in.
        if ($user->is_active === false) {
            return response()->json([
                'success' => false,
                'message' => 'This account has been deactivated.',
            ], 403);
        }

        // 4. Generate Sanctum authentication token.
        $token = $user
            ->createToken('paddlergo-api')
            ->plainTextToken;

        // 5. Return authenticated user information.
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
     * Authenticate a PaddlerGo user with a verified
     * Google Identity Services ID token.
     */
    public function google(
        Request $request,
        GoogleIdTokenVerifier $verifier
    ): JsonResponse {
        // 1. Validate the incoming Google ID token.
        $validated = $request->validate([
            'id_token' => [
                'required',
                'string',
                'max:8192',
            ],
        ]);

        // 2. Retrieve the configured Google Web Client ID.
        $clientId = config('services.google.client_id');

        if (! is_string($clientId) || trim($clientId) === '') {
            return response()->json([
                'success' => false,
                'message' => 'Google sign-in is not configured.',
            ], 503);
        }

        // 3. Verify the Google ID token on the backend.
        $claims = $verifier->verify(
            $validated['id_token'],
            $clientId
        );

        if ($claims === null) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid Google ID token.',
            ], 401);
        }

        // 4. Validate and normalize the verified Google email.
        $emailClaim = $claims['email'] ?? null;

        $email = is_string($emailClaim)
            ? Str::lower(trim($emailClaim))
            : '';

        if (
            ($claims['email_verified'] ?? false) !== true
            || filter_var($email, FILTER_VALIDATE_EMAIL) === false
        ) {
            return response()->json([
                'success' => false,
                'message' => 'A verified Google email address is required.',
            ], 401);
        }

        // 5. Validate the permanent Google account identifier.
        $googleId = $claims['sub'] ?? null;

        if (
            ! is_string($googleId)
            || trim($googleId) === ''
            || strlen($googleId) > 255
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid Google account identifier.',
            ], 401);
        }

        // 6. Identify an existing Google-linked account.
        $user = User::query()
            ->where('google_id', $googleId)
            ->first();

        // 7. Check whether the email belongs to another account.
        $emailOwner = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();

        // Prevent unauthorized automatic account linking.
        if (
            $emailOwner !== null
            && ($user === null || $emailOwner->id !== $user->id)
        ) {
            return response()->json([
                'success' => false,
                'message' => 'This email belongs to an existing account. Please use your original login method.',
            ], 409);
        }

        // 8. Create a new customer if no linked account exists.
        if ($user === null) {
            $nameClaim = $claims['name'] ?? null;

            $name = is_string($nameClaim)
                && trim($nameClaim) !== ''
                ? Str::limit(trim($nameClaim), 255, '')
                : Str::before($email, '@');

            $user = new User([
                'name' => $name,
                'username' => $this->googleUsername($email),
                'email' => $email,
                'password' => Hash::make(Str::random(40)),
            ]);

            // Prevent unauthorized role escalation.
            $user->role = 'customer';

            // Persist the verified Google account identifier.
            $user->google_id = $googleId;
        }

        // 9. Mark the matching Google email as verified.
        if (
            $user->email_verified_at === null
            && Str::lower($user->email) === $email
        ) {
            $user->email_verified_at = now();
        }

        // 10. Persist the authenticated user in the database.
        $user->save();

        // 11. Issue PaddlerGo's own Sanctum authentication token.
        $token = $user
            ->createToken('paddlergo-api')
            ->plainTextToken;

        // 12. Return the standard authentication response.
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
        ], 200);
    }

    /**
     * Generate a unique, valid PaddlerGo username
     * for a newly registered Google user.
     */
    private function googleUsername(string $email): string
    {
        $localPart = Str::before($email, '@');

        $safeLocalPart = preg_replace(
            '/[^a-z0-9_]+/',
            '_',
            Str::lower($localPart)
        ) ?? '';

        $safeLocalPart = trim($safeLocalPart, '_');

        $base = 'google_'.(
            $safeLocalPart !== ''
                ? $safeLocalPart
                : 'user'
        );

        $username = substr($base, 0, 30);

        $suffixNumber = 1;

        // Prevent duplicate usernames.
        while (
            User::query()
                ->where('username', $username)
                ->exists()
        ) {
            $suffix = '_'.$suffixNumber;

            $username = substr(
                $base,
                0,
                30 - strlen($suffix)
            ).$suffix;

            $suffixNumber++;
        }

        return $username;
    }

    /**
     * Logout the authenticated PaddlerGo user.
     */
    public function logout(Request $request): JsonResponse
    {
        // Retrieve the currently authenticated token.
        $token = $request->user()->currentAccessToken();

        // Revoke only the current Sanctum personal access token.
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'Logout successful. Your access token has been revoked.',
        ], 200);
    }
}

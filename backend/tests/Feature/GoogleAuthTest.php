<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\GoogleIdTokenVerifier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery\MockInterface;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    private const GOOGLE_CLIENT_ID = 'test-google-client-id';

    private const GOOGLE_ID_TOKEN = 'test-google-id-token';

    public function test_verified_google_id_token_creates_customer_and_returns_sanctum_session(): void
    {
        $this->configureGoogleClient();

        $this->mockGoogleClaims([
            'aud' => self::GOOGLE_CLIENT_ID,
            'email' => 'google.student@example.test',
            'email_verified' => true,
            'name' => 'Google Student',
            'sub' => 'google-subject-123',
        ]);

        $response = $this->postJson('/api/auth/google', [
            'id_token' => self::GOOGLE_ID_TOKEN,
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('user.name', 'Google Student')
            ->assertJsonPath('user.email', 'google.student@example.test')
            ->assertJsonPath('user.role', 'customer')
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonStructure([
                'success',
                'message',
                'user' => [
                    'id',
                    'name',
                    'username',
                    'email',
                    'role',
                ],
                'token_type',
                'token',
            ]);

        $this->assertSame(
            ['id', 'name', 'username', 'email', 'role'],
            array_keys($response->json('user'))
        );

        $user = User::query()
            ->where('email', 'google.student@example.test')
            ->firstOrFail();

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'role' => 'customer',
            'google_id' => 'google-subject-123',
        ]);

        $this->assertNotNull($user->email_verified_at);

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $user->id,
            'name' => 'paddlergo-api',
        ]);

        $token = $response->json('token');

        $this->assertIsString($token);
        $this->assertNotSame('', $token);

        $this->withToken($token)
            ->getJson('/api/test/customer')
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    public function test_google_cannot_automatically_link_existing_vendor_account(): void
    {
        $this->configureGoogleClient();

        $user = User::factory()->vendor()->unverified()->create([
            'email' => 'Existing.Vendor@example.test',
        ]);

        $this->mockGoogleClaims([
            'aud' => self::GOOGLE_CLIENT_ID,
            'email' => 'existing.vendor@example.test',
            'email_verified' => true,
            'name' => 'Google Vendor',
            'sub' => 'google-vendor-subject',
        ]);

        $this->postJson('/api/auth/google', [
            'id_token' => self::GOOGLE_ID_TOKEN,
        ])->assertStatus(409);

        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseCount('personal_access_tokens', 0);

        $this->assertNull($user->fresh()->google_id);
        $this->assertNull($user->fresh()->email_verified_at);
        $this->assertSame('vendor', $user->fresh()->role);
    }

    public function test_invalid_google_id_token_returns_401_without_creating_a_user(): void
    {
        $this->configureGoogleClient();

        $this->mockGoogleClaims(null);

        $response = $this->postJson('/api/auth/google', [
            'id_token' => self::GOOGLE_ID_TOKEN,
        ]);

        $response->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Invalid Google ID token.');

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_unverified_google_email_returns_401_without_creating_a_user(): void
    {
        $this->configureGoogleClient();

        $this->mockGoogleClaims([
            'aud' => self::GOOGLE_CLIENT_ID,
            'email' => 'unverified@example.test',
            'email_verified' => false,
            'name' => 'Unverified User',
            'sub' => 'unverified-google-subject',
        ]);

        $response = $this->postJson('/api/auth/google', [
            'id_token' => self::GOOGLE_ID_TOKEN,
        ]);

        $response->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath(
                'message',
                'A verified Google email address is required.'
            );

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_google_token_without_email_returns_401_without_creating_a_user(): void
    {
        $this->configureGoogleClient();

        $this->mockGoogleClaims([
            'aud' => self::GOOGLE_CLIENT_ID,
            'email_verified' => true,
            'name' => 'No Email User',
            'sub' => 'no-email-google-subject',
        ]);

        $response = $this->postJson('/api/auth/google', [
            'id_token' => self::GOOGLE_ID_TOKEN,
        ]);

        $response->assertUnauthorized()
            ->assertJsonPath(
                'message',
                'A verified Google email address is required.'
            );

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_missing_google_client_id_returns_503_without_verifying_token(): void
    {
        config()->set('services.google.client_id', '');

        $this->mock(
            GoogleIdTokenVerifier::class,
            function (MockInterface $mock): void {
                $mock->shouldNotReceive('verify');
            }
        );

        $response = $this->postJson('/api/auth/google', [
            'id_token' => self::GOOGLE_ID_TOKEN,
        ]);

        $response->assertServiceUnavailable()
            ->assertJsonPath('success', false)
            ->assertJsonPath(
                'message',
                'Google sign-in is not configured.'
            );

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_google_sign_in_requires_an_id_token(): void
    {
        $this->configureGoogleClient();

        $this->postJson('/api/auth/google', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['id_token']);

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_google_sign_in_reuses_linked_account(): void
    {
        $this->configureGoogleClient();

        $user = User::factory()->customer()->create([
            'email' => 'google.student@example.test',
        ]);

        $user->google_id = 'google-subject-123';
        $user->save();

        $this->mockGoogleClaims([
            'aud' => self::GOOGLE_CLIENT_ID,
            'email' => 'google.student@example.test',
            'email_verified' => true,
            'name' => 'Google Student',
            'sub' => 'google-subject-123',
        ]);

        $response = $this->postJson('/api/auth/google', [
            'id_token' => self::GOOGLE_ID_TOKEN,
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.role', 'customer')
            ->assertJsonPath('token_type', 'Bearer');

        $this->assertDatabaseCount('users', 1);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'google_id' => 'google-subject-123',
            'role' => 'customer',
        ]);

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $user->id,
            'name' => 'paddlergo-api',
        ]);
    }

    public function test_google_token_without_subject_is_rejected(): void
    {
        $this->configureGoogleClient();

        $this->mockGoogleClaims([
            'aud' => self::GOOGLE_CLIENT_ID,
            'email' => 'student@example.test',
            'email_verified' => true,
            'name' => 'Google Student',
        ]);

        $response = $this->postJson('/api/auth/google', [
            'id_token' => self::GOOGLE_ID_TOKEN,
        ]);

        $response->assertUnauthorized()
            ->assertJsonPath('success', false)
            ->assertJsonPath(
                'message',
                'Invalid Google account identifier.'
            );

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    /**
     * @param array<string, mixed>|null $claims
     */
    private function mockGoogleClaims(?array $claims): void
    {
        $this->mock(
            GoogleIdTokenVerifier::class,
            function (MockInterface $mock) use ($claims): void {
                $mock->shouldReceive('verify')
                    ->once()
                    ->with(
                        self::GOOGLE_ID_TOKEN,
                        self::GOOGLE_CLIENT_ID
                    )
                    ->andReturn($claims);
            }
        );
    }

    private function configureGoogleClient(): void
    {
        config()->set(
            'services.google.client_id',
            self::GOOGLE_CLIENT_ID
        );
    }
}

<?php

namespace App\Services;

interface GoogleIdTokenVerifier
{
    /**
     * Verify a Google Identity Services ID token for the configured web client.
     *
     * @return array<string, mixed>|null
     */
    public function verify(string $idToken, string $clientId): ?array;
}

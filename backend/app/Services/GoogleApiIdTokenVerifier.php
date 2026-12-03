<?php

namespace App\Services;

use Google\Client;
use Throwable;

class GoogleApiIdTokenVerifier implements GoogleIdTokenVerifier
{
    /**
     * @return array<string, mixed>|null
     */
    public function verify(string $idToken, string $clientId): ?array
    {
        try {
            $claims = (new Client(['client_id' => $clientId]))->verifyIdToken($idToken);
        } catch (Throwable) {
            return null;
        }

        if (
            ! is_array($claims)
            || ! is_string($claims['aud'] ?? null)
            || ! hash_equals($clientId, $claims['aud'])
        ) {
            return null;
        }

        return $claims;
    }
}

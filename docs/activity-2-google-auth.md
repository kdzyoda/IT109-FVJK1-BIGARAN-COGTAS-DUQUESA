
# Activity 2 — Google Authentication

## Project

PaddlerGo — Multi-Canteen Order & Student Delivery Hub

## Objective

Integrate Google Authentication into the existing Laravel REST API and Next.js application while preserving existing user authentication, database integrity, and Role-Based Access Control.

## Architecture

```mermaid
sequenceDiagram
    actor User
    participant Frontend as Next.js
    participant Google as Google Identity Services
    participant Backend as Laravel REST API
    participant Database as MySQL

    User->>Frontend: Continue with Google
    Frontend->>Google: Request Google authentication
    Google-->>Frontend: Google ID token
    Frontend->>Backend: POST /api/auth/google
    Backend->>Backend: Verify Google ID token
    Backend->>Database: Find verified Google identifier

    alt New Google identity
        Backend->>Database: Create customer account
    else Returning Google identity
        Database-->>Backend: Existing user account
    end

    Backend->>Database: Persist user and Sanctum token
    Backend-->>Frontend: User details and Bearer token
    Frontend-->>User: Authorized dashboard
```

Conflicting email ownership is rejected with HTTP 409 before account creation or authentication.

## Authentication ERD Supplement

```mermaid
erDiagram
    USERS ||--o{ PERSONAL_ACCESS_TOKENS : "receives Sanctum tokens"

    USERS {
        bigint id PK
        string name
        string username UK
        string email UK
        string google_id UK "Nullable"
        timestamp email_verified_at "Nullable"
        string password
        enum role
        string remember_token
        timestamp created_at
        timestamp updated_at
    }

    PERSONAL_ACCESS_TOKENS {
        bigint id PK
        string tokenable_type
        bigint tokenable_id
        string name
        string token UK
        text abilities
        timestamp last_used_at
        timestamp expires_at
        timestamp created_at
        timestamp updated_at
    }
```

The diagram represents the logical association between application users and their Sanctum tokens. Sanctum implements this association using polymorphic tokenable_type and tokenable_id attributes.

## Database Migration

Migration:

2026_12_03_151931_add_google_id_to_users_table.php

The migration adds the following attribute:

| Column | Data Type | Nullable | Constraint |
|---|---|---|---|
| google_id | VARCHAR(255) | Yes | UNIQUE |

Verified MySQL indexes:

- PRIMARY
- users_email_unique
- users_username_unique
- users_google_id_unique

No existing application tables were removed.

## Backend Implementation

Relevant files:

- backend/app/Http/Controllers/Api/AuthController.php
- backend/app/Models/User.php
- backend/app/Services/GoogleApiIdTokenVerifier.php
- backend/app/Services/GoogleIdTokenVerifier.php
- backend/config/services.php
- backend/routes/api.php
- backend/tests/Feature/GoogleAuthTest.php

## Frontend Implementation

Relevant files:

- frontend/src/components/google-button.tsx
- frontend/src/components/auth-provider.tsx
- frontend/src/app/login/page.tsx
- frontend/src/lib/api.ts

The official Google button is configured to use English localization.

## Account Security Policy

- Google ID tokens must be verified on the backend.
- Google subject identifiers must be valid.
- Google email addresses must be verified.
- New Google users are assigned the customer role.
- Existing roles cannot be changed through public authentication.
- Matching email addresses do not automatically authorize account linking.
- Existing Google-linked accounts are identified using google_id.
- Sanctum tokens are issued after successful authentication.

## Verified Test Results

| Verification | Result |
|---|---|
| Google Authentication tests | 9 passed |
| Complete backend tests | 80 passed |
| Assertions | 598 |
| Frontend TypeScript | Passed |
| Frontend production build | Passed |
| Actual Google account login | Successful |
| Google Authentication HTTP response | 200 OK |
| Customer dashboard redirection | Successful |
| MySQL identity persistence | Verified |
| Database uniqueness constraints | Verified |

## Development Contributions

Duquesa:

- Google identity database migration
- Permanent identity storage
- Secure account identification
- Unauthorized account-linking prevention
- Additional security tests
- Google Cloud configuration
- PHP SSL certificate troubleshooting
- English Google button localization
- Live database verification

Cogtas:

- Google sign-in interface
- Frontend authentication development

Bigaran:

- Google Authentication API baseline
- Google token verification service
- API integration
- Initial Google Authentication tests

## References

Instructor's repository:
https://github.com/romantiko2/verdant

Instructor's tutorial:
https://www.youtube.com/watch?v=QIbVjsCD8dw

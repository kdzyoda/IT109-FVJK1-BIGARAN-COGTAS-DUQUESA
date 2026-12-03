# Activity 1 Authentication QA Notes

**Tester:** Queenith Jean Bigaran  
**Role:** API Integration & QA  
**Environment:** Local Next.js frontend with Laravel API and seeded SQLite data  
**Scope:** Authentication and role-based dashboard access. Checkout is excluded from the Activity 1 demo by team agreement.

## Results

| Check | Result | Notes |
|---|---|---|
| Sign in with valid credentials | Pass | Seeded customer account signed in successfully. |
| Sign in with an incorrect password | Pass | The app displays an error and does not sign in. |
| Session after page refresh | Pass | The signed-in session remains active after refresh. |
| Sign out | Pass | Sign-out succeeds. |
| Customer dashboard access | Pass | Customer account reaches the customer dashboard. |
| Role-specific dashboard access | Pass | Seeded roles reach their expected dashboards; cross-role access checks worked as expected. |
| Valid registration | Pass | API returned `201`, assigned the `customer` role, and returned a token. |
| Duplicate username or email | Pass | API returned `422` with field-specific validation errors. |
| Weak password or mismatched confirmation | Pass | API returned `422` with a password validation error. |
| Login with email | Pass | Signed in through the updated frontend using the seeded customer's email. The Laravel API accepted the email and returned the customer account. |
| Google sign-in API contract | Pass | Mock-backed feature tests cover new customer creation, existing-user sign-in and role preservation, invalid tokens, unverified or missing emails, missing client ID configuration, required ID-token validation, and the Sanctum response/session. |
| Backend authentication regression tests | Pass | `GoogleAuthTest`, `AuthTest`, and `RoleAccessTest`: 15 tests passed. |
| Frontend static checks | Pass | `npm run lint`, `npx tsc --noEmit`, and `npm run build -- --webpack` passed. |
| Live Google sign-in in the browser | Pending local setup | Requires a Google Web Client ID and authorized JavaScript origin; the credential-dependent flow could not be exercised without those local settings. |

## Excluded from this demo

- Checkout and payment were not tested because checkout is excluded from Activity 1.
- Image upload was not tested.
- Live Google provider sign-in, browser session restoration after Google sign-in, browser logout after Google sign-in, and the resulting dashboard navigation were not tested because no Google Web Client ID was configured. The implementation reuses the existing auth provider session and role routing.

## Follow-up

- The frontend reads `NEXT_PUBLIC_API_BASE_URL` and falls back to `http://127.0.0.1:8000`; set the environment variable to the team's confirmed Laravel base URL when running the integration.
- Set the same Web Client ID in `backend/.env` (`GOOGLE_CLIENT_ID`) and `frontend/.env.local` (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`), then authorize the frontend origin in Google Cloud Console to run the remaining live Google checks.

## QA summary

The Activity 1 authentication and role-access checks passed in the local environment, including email login through the updated frontend. Mock-backed Google API cases, backend authentication regressions, frontend lint, and TypeScript checks passed. Live Google provider and browser session checks still require the local Google Web Client ID setup. These notes record local development checks, not a production test.

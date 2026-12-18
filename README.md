
# PaddlerGo

## Multi-Canteen Order & Student Delivery Hub

PaddlerGo is a campus-based food ordering and student delivery management system designed to connect customers, canteen vendors, student deliverypersons, and system administrators through a centralized web application.

## Academic Project Scope

### Activity 1 — User Authentication and REST API Implementation

- Customer registration
- Username and email authentication
- Regular expression validation
- Laravel Sanctum authentication
- Role-Based Access Control (RBAC)
- MySQL database integration
- REST API implementation

### Activity 2 — Google Authentication

- Google Identity Services integration
- Google Cloud OAuth Web Client configuration
- Server-side Google ID token verification
- Permanent Google account identity storage
- Secure account identification
- Unauthorized account-linking prevention
- Laravel Sanctum token issuance
- Role-based dashboard redirection
- English Google sign-in button localization
- Automated and live authentication testing

Payment gateway integration and custom Google username onboarding are reserved for the final project.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS, shadcn UI |
| Backend | Laravel 13 REST API |
| Database | MySQL |
| Application Authentication | Laravel Sanctum |
| Google Authentication | Google Identity Services |
| Google Verification Library | Google API Client for PHP |
| Authorization | Role-Based Access Control |
| Automated Testing | PHPUnit |
| API Testing | Postman |
| Version Control | Git and GitHub |

## Development Team

| Member | Responsibility |
|---|---|
| Duquesa | Repository Owner, Lead Backend Developer, Database and ERD, Google Cloud Configuration |
| Cogtas | Frontend Development and User Interface |
| Bigaran | REST API Integration and Quality Assurance |

## Repository Structure

```text
backend/                         Laravel REST API
frontend/                        Next.js application
docs/api-documentation.md        REST API contract
docs/activity-1-qa-notes.md       Activity 1 QA findings
docs/activity-2-google-auth.md    Google Authentication documentation
```

## User Roles

- customer — default role for public registration
- vendor — canteen management and order processing
- deliveryperson — student delivery management
- admin — administrative management and monitoring

The frontend may display the deliveryperson role as runner.

Roles are assigned and enforced by the backend. Public registration and Google sign-in cannot assign elevated roles.

## Backend Setup

### Initial Installation

```powershell
cd backend
composer install
```

For a new installation only, create the environment file if it does not already exist:

```powershell
if (!(Test-Path .env)) {
    Copy-Item .env.example .env
    php artisan key:generate
}
```

Configure the existing MySQL connection in backend/.env.

Example:

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=paddlergo_db
DB_USERNAME=YOUR_DATABASE_USERNAME
DB_PASSWORD=YOUR_DATABASE_PASSWORD
```

Create the database manually if it does not exist.

Apply database migrations:

```powershell
php artisan migrate
```

Do not use migrate:fresh on an existing database containing important records.

### Start the Backend

```powershell
php artisan config:clear
php artisan serve --host=127.0.0.1 --port=8000
```

Backend URL:

http://127.0.0.1:8000

## Frontend Setup

Open another terminal:

```powershell
cd frontend
npm ci
```

Create the local environment file only if necessary:

```powershell
if (!(Test-Path .env.local)) {
    Copy-Item .env.example .env.local
}
```

Configure frontend/.env.local:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

Start the frontend:

```powershell
npm run dev
```

Frontend URL:

http://localhost:3000

## Google Authentication Setup

1. Create or select a Google Cloud project.
2. Configure Google Auth Platform.
3. Configure the application audience.
4. Create an OAuth client with the Web application type.
5. Register the authorized JavaScript origins.
6. Add authorized test users if required.
7. Copy the Google Web Client ID.

Local authorized JavaScript origins:

```text
http://localhost
http://localhost:3000
```

Configure backend/.env:

```dotenv
GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

Configure frontend/.env.local:

```dotenv
NEXT_PUBLIC_GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

Both Client IDs must match.

Google Authentication uses the Google Identity Services ID token flow. A Google client secret and redirect URI are not required for the implemented popup flow.

Restart both applications after modifying their environment configuration.

## Google Authentication Security

The Laravel backend verifies the Google ID token before accepting the user's identity.

The verified Google subject identifier is stored in the nullable, unique google_id column of the users table.

New Google users receive:

- A verified Google identity
- A generated unique username
- A securely hashed random password
- The default customer role
- A Laravel Sanctum authentication token

Returning Google users are identified using their stored Google identifier.

Existing password-based accounts are not automatically linked based solely on matching email addresses. Conflicting email ownership returns HTTP 409.

## Authentication API Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/register | Public |
| POST | /api/login | Public |
| POST | /api/auth/google | Public |
| GET | /api/user | Authenticated |
| POST | /api/logout | Authenticated |
| GET | /api/test/customer | Customer |
| GET | /api/test/vendor | Vendor |
| GET | /api/test/deliveryperson | Deliveryperson |
| GET | /api/test/admin | Administrator |

See docs/api-documentation.md for additional application endpoints.

## Testing and Verification

Before running automated tests, verify that phpunit.xml uses an isolated testing database.

```powershell
cd backend
php artisan test
```

Latest verified backend results:

- 80 passing tests
- 598 assertions
- 9 Google Authentication tests
- No failed tests

Frontend verification:

```powershell
cd frontend
npx tsc --noEmit
npm run build
```

Latest verified frontend results:

- TypeScript validation passed
- Production build passed
- Static page generation completed

Live Google Authentication returned HTTP 200, redirected the authenticated customer to the customer dashboard, and persisted the Google identity in MySQL.

## PHP SSL Certificate Troubleshooting

If Google ID token verification fails because PHP cannot validate Google's HTTPS certificates, configure a trusted CA certificate bundle in the active php.ini file.

Download the official CA bundle from:

https://curl.se/ca/cacert.pem

Configure curl.cainfo and openssl.cafile to point to the downloaded certificate bundle.

Example for a Windows PHP installation:

```ini
curl.cainfo = "C:/php84/cacert.pem"
openssl.cafile = "C:/php84/cacert.pem"
```

Adjust the paths to match the local PHP installation.

Restart the Laravel server afterward.

Never disable SSL certificate verification.

## Security Guidelines

- Never commit environment files.
- Never expose database passwords or application tokens.
- Never expose Google Client Secrets.
- Never trust client-provided role assignments.
- Always verify Google ID tokens on the backend.
- Preserve database uniqueness constraints.
- Use HTTPS in production.

## Known Limitations and Future Enhancements

- Custom username selection during Google onboarding
- Authenticated Google account linking
- Concurrent registration conflict handling
- Complete frontend integration for remaining application modules
- Production authentication hardening
- Payment gateway integration for the final project

## Development Branches

- main
- feature/backend-auth-duquesa
- feature/frontend-nextjs-cogtas
- feature/api-integration-bigaran

The main branch contains reviewed and integrated team contributions.

## Instructor Reference for Activity 2 - Google Auth

Verdant Shop:
https://github.com/romantiko2/verdant

Google Authentication Tutorial:
https://www.youtube.com/watch?v=QIbVjsCD8dw

# PaddlerGo Backend (Laravel 13 REST API)

Multi-Canteen Order & Student Delivery Hub API for IT 109 (System Integration and Architecture).

## Local Setup

1. Install dependencies:
   ```powershell
   composer install
   ```
2. Configure environment variables:
   ```powershell
   Copy-Item .env.example .env
   php artisan key:generate
   ```
3. Run migrations and seed demo accounts/data:
   ```powershell
   php artisan migrate --seed
   ```
4. Start the local API server:
   ```powershell
   php artisan serve --host=127.0.0.1 --port=8000
   ```
5. Run automated tests:
   ```powershell
   php artisan test
   ```

## Required Environment Variables (`.env`)

- **Database:** `DB_CONNECTION` (`sqlite` for local, `pgsql` for Supabase PostgreSQL)
- **Google OAuth:** `GOOGLE_CLIENT_ID`
- **PayMongo Sandbox:** `PAYMONGO_SECRET_KEY`, `PAYMONGO_WEBHOOK_SECRET`, `PAYMONGO_SUCCESS_URL`, `PAYMONGO_CANCEL_URL`
- **Delivery Fee:** `PADDLERGO_DELIVERY_FEE_CENTAVOS` (`1000` = ₱10.00)
- **Cache (Redis / Built-in):** `CACHE_STORE` (`redis` or `database`), `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`
- **Object Storage:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` *(or `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`)*
- **Google SMTP:** `MAIL_MAILER=smtp`, `MAIL_HOST=smtp.gmail.com`, `MAIL_PORT=587`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`
- **CORS & Security:** `CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000`, `CAPTCHA_REQUIRED=false`

## Seeded Demo Accounts (Password: `Passw0rd!`)

| Username | Role |
|---|---|
| `admin01` | `admin` |
| `vendor01` | `vendor` |
| `runner01` | `deliveryperson` |
| `customer01` | `customer` |

# AMAL Digital Menu Platform

AMAL is a multi-tenant digital menu platform for hospitality businesses in Ethiopia.

## Current MVP scope and release status

The current commercial MVP is **AMAL Digital Menu + QR**. It is intentionally narrower than the future AMAL hospitality operating system.

### Included in the current implementation
- Business registration with a pending-approval state and owner login after approval.
- Super Admin business approval, rejection, and suspension.
- Owner/Manager menu category and product creation, editing, deletion, and availability management.
- Staff read-only menu access; server-side membership checks and PostgreSQL Row-Level Security.
- Public mobile menu at `/m/<business-slug>`; customers do not need an app or account.
- English, Amharic, and Afaan Oromo menu fields and multilingual product search.
- QR code download as PNG and SVG for approved businesses.
- ETB prices and optional promotional prices, validated by the API and database.
- Free-forever Standard registration. Premium and Premium++ are future releases and are not selectable in this MVP.

### Not included or not yet operational
- Customer ordering, cart, delivery, inventory, or AMAL payment processing.
- QR scan analytics or customer tracking.
- Image/video file uploads (menu media currently uses externally hosted URLs).
- Operational support-ticket workflow and subscription payment verification.
- Live password-reset email until Resend sender/API settings are configured.

AMAL does not collect or hold customer payments. If a business takes payment for an order, the customer pays that business directly using the business's own payment methods. The current MVP does not implement ordering or payment processing.

### Release status
The latest development branch has passed TypeScript validation, PostgreSQL migrations, unit/security and real-PostgreSQL integration tests, and the production frontend build in GitHub Actions. The isolated Neon staging branch has migrations 001–007 applied and verified. This is not a production deployment or a completed real-device acceptance test.

Production launch remains blocked on owner-controlled hosting/database credentials, verified email sender configuration if password reset is required, final HTTPS/proxy configuration, mobile browser/QR acceptance testing, and explicit approval for production migration/deployment. No production database or live service is changed by this repository workflow.

## Development

```bash
npm install --legacy-peer-deps
cp .env.example .env
npm run migrate
npm run server
npm run dev
```

The public menu is available at `/m/<business-slug>`. Owner login is `/dashboard`; the administrator login is `/admin`.

For local development, run `npm run server` and `npm run dev` in separate terminals. Vite proxies `/api/*` requests to `http://127.0.0.1:3001` by default; set `API_PROXY_TARGET` when the API server runs elsewhere. The same proxy is enabled for Vite preview.

## PostgreSQL

Set `DATABASE_URL` to the dedicated non-owner application-role PostgreSQL connection string. Set `MIGRATION_DATABASE_URL` to a separate owner/migration connection used only by `npm run migrate`; if omitted, migrations use `DATABASE_URL` (suitable for local development only). The migration command applies SQL files in `server/migrations`.

No paid PostgreSQL, hosting, DNS, or payment infrastructure is provisioned by this repository. Provisioning requires approval.

## Security

- Passwords use bcrypt with cost 12.
- Password-reset requests and confirmation have a public reset screen; links are delivered through Resend only when `RESET_EMAIL_API_KEY`, `RESET_EMAIL_FROM`, and an HTTPS `APP_URL` are configured. Reset tokens are stored as SHA-256 hashes, expire after 30 minutes, and previous unused tokens are revoked when a new request is issued. No reset token is written to application logs. Until email delivery is configured, the API returns a generic response and does not create unusable reset tokens.
- Sessions use opaque 256-bit cookies stored as SHA-256 hashes in PostgreSQL.
- Protected business routes independently verify membership.
- Super Admin routes verify the server-backed user role.
- Public menu responses contain no subscription, ownership, analytics, or owner account data.
- Mutation requests reject a mismatched `Origin` header when configured.
- Login throttling uses hashed email/IP identifiers and persistent PostgreSQL counters. Configure `TRUST_PROXY_HOPS` only after confirming the hosting proxy chain; keep it at `0` until the application is reachable only through the trusted proxy path. Never trust arbitrary forwarded headers or expose the app directly when a non-zero hop count is configured.
- Database migrations are serialized with a PostgreSQL advisory lock and tracked by filename and SHA-256 checksum. Applied migration files must not be edited; create a new numbered migration instead.
- Product/category writes are restricted by business membership role and tenant-scoped SQL predicates. A composite foreign key migration additionally enforces that each product and category belong to the same business.
- PostgreSQL Row-Level Security is enabled for businesses, memberships, menu categories/products, subscriptions, subscription payments, audit logs, and QR codes. Each API request uses one checked-out PostgreSQL connection and transaction; the server sets transaction-local `amal.user_id` and `amal.is_super_admin` context before protected queries. The connection is committed/rolled back and released after the response, preventing tenant context from leaking between pooled requests.
- **Production runtime must use a dedicated non-owner database role with `NOSUPERUSER NOBYPASSRLS`.** Do not run the web server with the migration/database-owner credentials. After applying migrations with the owner role, provision an application role and grant only the required schema/table/sequence privileges. Example (replace the password through a secure secret manager; never commit it):
  
  ```sql
  CREATE ROLE amal_app LOGIN PASSWORD 'REPLACE_WITH_SECRET'
    NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  GRANT CONNECT ON DATABASE amal TO amal_app;
  GRANT USAGE ON SCHEMA public, amal_private TO amal_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO amal_app;
  GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO amal_app;
  GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA amal_private TO amal_app;
  REVOKE ALL ON TABLE schema_migrations FROM amal_app;
  ```
  
  Configure the application `DATABASE_URL` with this role. Configure `MIGRATION_DATABASE_URL` with the migration-owner connection and use it only for reviewed migrations. Review table grants as new tables are added. CI explicitly tests with a separate non-owner, non-bypass application role.


## Initial Super Admin account

A fresh database does not contain a default administrator account. Create the first Super Admin once, from a trusted workstation, after applying migrations and before opening business registration to the public.

1. Set `MIGRATION_DATABASE_URL` in a local, untracked environment file to the database-owner/migration connection. Do not use the web application's non-owner role for this bootstrap.
2. Set `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_NAME`, and a unique `SUPER_ADMIN_PASSWORD` of at least 16 characters in that same private environment.
3. Run `npm run admin:create`.
4. Remove the three `SUPER_ADMIN_*` values from the environment immediately after successful creation. Keep the migration connection secret protected.
5. Sign in through `/admin` and verify the account can approve a test business.

The command is deliberately one-time: it refuses to run if an active Super Admin already exists, and it never promotes or overwrites an existing account. It does not print the password or store credentials in source control. Do not add a default/demo administrator or commit secrets.

## Backups

Use provider-native point-in-time recovery where available. At minimum schedule a daily logical backup and test restoration quarterly.

Example logical backup for an approved environment:

```bash
pg_dump "$DATABASE_URL" --format=custom --file="amal-$(date +%F).dump"
pg_restore --list amal-YYYY-MM-DD.dump
```

Encrypt backups, restrict storage access, rotate credentials, and document restore ownership. Never commit database dumps or secrets.

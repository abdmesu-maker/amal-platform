# AMAL Digital Menu Platform

AMAL is a multi-tenant digital menu platform for hospitality businesses in Ethiopia.

## Development

```bash
npm install --legacy-peer-deps
cp .env.example .env
npm run migrate
npm run server
npm run dev
```

The public menu is available at `/m/<business-slug>`. Owner login is `/dashboard`; the administrator login is `/admin`.

## PostgreSQL

Set `DATABASE_URL` to a PostgreSQL 14+ connection string. `npm run migrate` applies the SQL migrations in `server/migrations`.

No paid PostgreSQL, hosting, DNS, or payment infrastructure is provisioned by this repository. Provisioning requires approval.

## Security

- Passwords use bcrypt with cost 12.
- Password-reset links are delivered through Resend only when `RESET_EMAIL_API_KEY`, `RESET_EMAIL_FROM`, and an HTTPS `APP_URL` are configured. Reset tokens are stored as SHA-256 hashes, expire after 30 minutes, and previous unused tokens are revoked when a new request is issued. No reset token is written to application logs. Until email delivery is configured, the API returns a generic response and does not create unusable reset tokens.
- Sessions use opaque 256-bit cookies stored as SHA-256 hashes in PostgreSQL.
- Protected business routes independently verify membership.
- Super Admin routes verify the server-backed user role.
- Public menu responses contain no subscription, ownership, analytics, or owner account data.
- Mutation requests reject a mismatched `Origin` header when configured.
- Login throttling uses hashed email/IP identifiers and persistent PostgreSQL counters. Configure `TRUST_PROXY_HOPS` only after confirming the hosting proxy chain; keep it at `0` until the application is reachable only through the trusted proxy path. Never trust arbitrary forwarded headers or expose the app directly when a non-zero hop count is configured.
- Database migrations are serialized with a PostgreSQL advisory lock and tracked by filename and SHA-256 checksum. Applied migration files must not be edited; create a new numbered migration instead.
- Product/category writes are restricted by business membership role and tenant-scoped SQL predicates. A composite foreign key migration additionally enforces that each product and category belong to the same business.

## Backups

Use provider-native point-in-time recovery where available. At minimum schedule a daily logical backup and test restoration quarterly.

Example logical backup for an approved environment:

```bash
pg_dump "$DATABASE_URL" --format=custom --file="amal-$(date +%F).dump"
pg_restore --list amal-YYYY-MM-DD.dump
```

Encrypt backups, restrict storage access, rotate credentials, and document restore ownership. Never commit database dumps or secrets.

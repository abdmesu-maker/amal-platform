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
- Sessions use opaque 256-bit cookies stored as SHA-256 hashes in PostgreSQL.
- Protected business routes independently verify membership.
- Super Admin routes verify the server-backed user role.
- Public menu responses contain no subscription, ownership, analytics, or owner account data.
- Mutation requests reject a mismatched `Origin` header when configured.

## Backups

Use provider-native point-in-time recovery where available. At minimum schedule a daily logical backup and test restoration quarterly.

Example logical backup for an approved environment:

```bash
pg_dump "$DATABASE_URL" --format=custom --file="amal-$(date +%F).dump"
pg_restore --list amal-YYYY-MM-DD.dump
```

Encrypt backups, restrict storage access, rotate credentials, and document restore ownership. Never commit database dumps or secrets.

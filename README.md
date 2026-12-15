# AMAL — Digital Menu, QR Ordering & Hospitality Operations

AMAL (أمل) is a multi-tenant hospitality platform being developed for businesses in Jimma, Ethiopia, with a path to broader markets.

**Product principle:** One platform for every food and hospitality business.

## Product scope

The platform is being developed in staged releases:

- **Digital presence:** business profile, multilingual digital menu, categories, products, QR code and mobile-first public menu at `/m/<business-slug>`.
- **Customer ordering:** guest cart and checkout, pickup/dine-in order capture, order tracking and business order management.
- **Business operations:** dashboard, order workflow, reporting, support tickets and staff/manager access.
- **Platform operations:** business approval, subscription administration, manual payment verification, support queue and audit trail.

Customer QR scans open a mobile web page; customers do not need to install an app or create an account to view a menu or submit a guest order.

## Subscription and commercial policy

**AMAL has no free subscription. Every subscription tier is paid.**

- **Standard:** paid digital business presence.
- **Premium:** paid customer growth and sales capabilities.
- **Premium++:** paid complete business operating system.

Prices, billing periods, feature entitlements and commercial terms must be configured and approved by AMAL. Do not invent prices, grant free-forever access, or silently activate a paid subscription.

Subscription payment activation is manual: a business submits its payment details; an authorized Super Admin independently verifies the payment against the relevant provider/bank record; only then may the paid tier be activated. A screenshot by itself is not proof of payment. Every decision must be auditable.

## Customer payments

AMAL does not collect, hold, process, or settle a business's customer payments. Customers pay the business directly using payment methods supplied by that business, such as Telebirr, CBE Birr, or another Ethiopian bank. AMAL's subscription payments are a separate commercial flow.

## Languages, currency and localization

- English, Amharic and Afaan Oromo.
- ETB for displayed prices and subscription payment records.
- Africa/Addis_Ababa for business reporting and date boundaries.
- Mobile-first, low-bandwidth-friendly public experiences.

## Security requirements

- Strict tenant isolation and server-side membership authorization.
- PostgreSQL Row-Level Security with a dedicated non-owner, non-superuser, non-BYPASSRLS application role.
- No customer-facing leakage of private business, subscription, ownership or analytics data.
- Auditable administrator actions, especially business approval and subscription payment verification.
- Secrets must be supplied through secure environment configuration and must never be committed.
- Never use production database credentials for development or CI.

## Verification and release status

The development branch's latest recorded GitHub Actions run passed TypeScript validation, PostgreSQL migrations in an isolated CI database, non-owner application-role checks, unit and PostgreSQL integration tests, and the production frontend build.

This is not a production launch. Staging migration application, real-device QR/order acceptance, production hosting and DNS/TLS configuration, initial Super Admin setup, and production migration/deployment remain separate release gates. Production changes and PR merge require explicit owner approval.

## Local development

```bash
npm install --legacy-peer-deps
cp .env.example .env
npm run migrate
npm run server
npm run dev
```

Run `npm run server` and `npm run dev` in separate terminals. Vite proxies `/api/*` to `http://127.0.0.1:3001` by default.

## Database operations

Set `DATABASE_URL` to the dedicated non-owner application-role connection. Set `MIGRATION_DATABASE_URL` to a separate migration-owner connection used only by `npm run migrate`. Production migrations must be reviewed and explicitly approved before execution.

## Initial Super Admin

A fresh database must not contain a default administrator. Create the first Super Admin from a trusted workstation after reviewed migrations, using the one-time `npm run admin:create` flow and private environment variables. Remove bootstrap credentials from the environment after creation. Never commit credentials or create a shared default admin.

## Backups and recovery

Use provider-native point-in-time recovery where available. Schedule encrypted backups, restrict access, rotate credentials, and test restoration regularly. A backup is not considered verified until a restore test succeeds.

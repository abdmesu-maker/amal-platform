# AMAL Digital Menu + QR — Release Checklist

**Scope:** Revenue-first Digital Menu + QR MVP for hospitality businesses, beginning in Jimma, Ethiopia.  
**Release target:** A controlled pilot after all owner-controlled production steps and acceptance checks are complete.

## Current development verification

- [x] Separate development branch: `fix/auth-login-throttling`
- [x] Pull request #2 opened against `main`; intentionally left draft and unmerged.
- [x] TypeScript validation passes.
- [x] PostgreSQL migrations apply in CI.
- [x] Unit/security and real-PostgreSQL integration tests pass in CI.
- [x] Production frontend build passes in CI.
- [x] Migrations 001–007 applied to isolated Neon staging branch `amal-staging` and migration ledger checksums reconciled.
- [x] Staging application role verified as non-superuser and `NOBYPASSRLS`.
- [x] Migration 006 promotional-price constraint validated; no invalid existing rows found.
- [x] Migration 007 free Standard subscription activation behavior verified against business approval status.
- [x] Password-reset request throttling regression test passes in CI.
- [x] Staging smoke-test fixtures removed and compute endpoint suspended after verification.
- [x] Public plan copy aligned to free-forever Standard; paid tiers shown as future releases.
- [x] No production database writes or migrations; no production deployment or paid provisioning.

## Production deployment gates — owner action required

These are deliberately not automated by this development workflow.

- [ ] Choose/confirm the production hosting provider and deployment target.
- [ ] Create production secrets directly in the hosting provider's secure environment-variable settings. Do not paste secrets into chat, source files, GitHub commits, or logs.
- [ ] Set `DATABASE_URL` to a dedicated application role with `NOSUPERUSER NOBYPASSRLS`; do not use the database owner credential for the web runtime.
- [ ] Set `MIGRATION_DATABASE_URL` separately for reviewed migration execution only.
- [ ] Set `APP_URL` to the final HTTPS public origin.
- [ ] Set `APP_ORIGINS` to the exact allowed HTTPS origin(s).
- [ ] Confirm reverse-proxy topology, then set `TRUST_PROXY_HOPS` to the exact trusted hop count. Keep it at `0` until verified.
- [ ] Configure domain DNS and TLS/HTTPS at the chosen provider.
- [ ] If password reset is required for pilot launch, verify a sender domain with Resend and configure `RESET_EMAIL_API_KEY` and `RESET_EMAIL_FROM` in the hosting secret manager.
- [ ] Configure backups and verify a restore procedure.
- [ ] Review the production database migration plan and approve it explicitly before running any migration against production.
- [ ] Approve production deployment explicitly after reviewing the tested commit and environment settings.

## Pre-pilot acceptance tests

Run these against the deployed candidate with test accounts and non-production test data first.

- [ ] Register a new business; verify it is pending and not publicly visible.
- [ ] As Super Admin, approve it; verify its public menu becomes available.
- [ ] Sign in as the owner; create, edit, reorder, and delete a category.
- [ ] Create, edit, mark unavailable, and delete a product; verify ETB and promotional pricing.
- [ ] Confirm a promotional price above the regular price is rejected.
- [ ] Download both PNG and SVG QR codes; scan each using at least two Android camera/QR apps.
- [ ] Confirm each QR opens the correct `https://<production-host>/m/<slug>` menu in a mobile browser without installing an app or signing in.
- [ ] Confirm English, Amharic, and Afaan Oromo menu names/descriptions and search behave correctly.
- [ ] Confirm pending, rejected, and suspended businesses cannot be accessed publicly or download QR codes.
- [ ] Confirm staff cannot mutate menu data, managers cannot edit owner-only business profile fields, and a second tenant cannot access the first tenant's data.
- [ ] Confirm customer-facing pages never expose owner email, membership, subscription, or internal analytics fields.
- [ ] Confirm error, empty-menu, slow-network, and missing-image states on low-end Android devices.
- [ ] Verify responsive layout, keyboard navigation, form labels, and screen-reader basics.
- [ ] Verify logs contain no passwords, session tokens, password-reset tokens, or database connection strings.

## Scope intentionally deferred

Ordering/cart, delivery, customer payment collection, AMAL payment processing, advanced analytics, file uploads, support tickets, and paid subscription activation are not part of the current menu-and-QR MVP. Do not represent these as available until implemented and tested.

## Release rule

Keep PR #2 draft and unmerged until the owner reviews and approves the release. Never modify the production Neon branch, deploy, change DNS, or incur paid infrastructure spend without explicit approval.

# AMAL Development Update — 2026-12-16

**Current working branch:** `fix/auth-login-throttling`  
**Current pull request:** [#2](https://github.com/abdmesu-maker/amal-platform/pull/2) — open, draft, unmerged  
**Latest verified CI commit:** `a4d35486ace5b4a23a203d1e79a50362fbafade4`  
**CI run:** #67 — TypeScript validation, automated tests, and production build all passed.

## Changes completed in this development increment

- Server-side business membership authorization now distinguishes Owner, Manager, and Staff.
- Staff have read-only business/menu access. Managers can manage menu content and generate QR codes. Owner-only business controls remain reserved to Owners.
- Category and product update/delete API routes now exist. SQL writes are scoped by both business ID and resource ID.
- Category deletion refuses to proceed while products remain in that category.
- Business dashboard now exposes category and product editing, deletion, and availability controls. Profile inputs are read-only for non-owners.
- Dashboard context methods call the secured menu APIs and update local state after successful responses.
- Added manager-positive-path, staff-denial, and cross-business category assignment regression coverage.
- Migration runner now serializes runs with a PostgreSQL advisory lock and records SHA-256 checksums in `schema_migrations`. Applied migration files cannot be silently changed.
- Migration `003_tenant_safe_menu_categories.sql` adds a composite tenant-aware foreign key and rejects pre-existing cross-business product/category relationships. The new constraint is restrictive on category deletion.
- Login throttling now has an explicit `TRUST_PROXY_HOPS` setting. Default is zero; production must configure the exact trusted proxy topology rather than blindly trusting forwarded headers.
- README and `.env.example` document these operational safeguards.

## Current verification and limitations

- The latest recorded CI run #67 passed all three stages: TypeScript validation, Vitest/Supertest tests, and Vite production build.
- CI is not a substitute for live PostgreSQL integration or browser acceptance testing.
- No production Neon migration, database write, deployment, DNS change, or paid infrastructure provisioning was performed.
- The migration runner and migration 003 are committed but have not been applied to the user's Neon project.
- Production proxy hop count remains unconfigured until the actual hosting topology is confirmed.
- Email delivery for password reset is not integrated.
- Business profile update API, staff invitations/role management, ownership transfer, subscription verification UI, support-ticket workflows, ordering, and payment features remain outside the completed menu CRUD increment.
- PostgreSQL Row-Level Security is not yet enabled; API-level tenant enforcement and the composite foreign key are not a substitute for production RLS.
- Browser responsive, accessibility, and performance acceptance tests remain outstanding.

## Release decision

**Development CI: PASS. Production/pilot release: NOT YET APPROVED.**

Before a Jimma pilot, apply migrations only to an explicitly approved non-production database first, run live database and cross-tenant tests, verify the hosting proxy chain, complete browser acceptance testing, and review the remaining account/profile and operational workflows. Keep this PR draft until that review is complete.

---

# AMAL Platform — Original Repository Audit

**Audit date:** 2026-12-15
**Repository:** abdmesu-maker/amal-platform
**Branch:** feature/autonomous-commercial-readiness
**Baseline commit:** 83160cf

## Executive assessment

The repository is a single-page React/Vite UI prototype. It does not contain a backend, database schema, migrations, persistent API, or authentication system. The browser `role` state, mock arrays, and `localStorage` records are the authoritative implementation. This is **NOT READY** for business, customer, or administrative use.

The next implementation step is to establish a real server and PostgreSQL-backed MVP, preserving the existing AMAL visual identity and dashboards.

## Architecture before changes

- React 19 + TypeScript SPA with Vite.
- Tailwind CSS 4 integration.
- React context as the only application state store.
- `localStorage` as the persisted data store for businesses, categories, products, tickets, audit logs, and favorites.
- No router package or URL routing; experience is selected with `role` state.
- No Express application in source despite Express being declared.
- Static in-browser QR SVG generation.
- Mock Unsplash and Mixkit image/video URLs.
- No tests, migrations, seed tooling, or API documentation.

## Repository inventory

| File | Purpose |
|---|---|
| `src/App.tsx` | Root role switch |
| `src/context/AppContext.tsx` | Browser-local state and all mutation logic |
| `src/mockData.ts` | Hardcoded demo businesses, menus, tickets, and logs |
| `src/types.ts` | Frontend domain interfaces |
| `src/components/landing/PlatformLanding.tsx` | Public landing and demo registration |
| `src/components/common/Header.tsx` | Brand, language UI, and role switcher |
| `src/components/business/BusinessDashboard.tsx` | Owner menu/profile/QR UI |
| `src/components/customer/PublicMenuView.tsx` | Public menu UI |
| `src/components/admin/SuperAdminDashboard.tsx` | Admin UI |
| `src/index.css` | Tailwind entry point |
| `index.html` | SPA shell and metadata |
| `vite.config.ts` | Vite/Tailwind configuration |
| `package.json` | Frontend dependencies and scripts |
| `.env.example` | Placeholder Gemini/APP_URL values |

## Baseline validation

- TypeScript lint: **BLOCKED** — dependencies were not installed; `tsc: not found`.
- Production build: **BLOCKED** — dependencies were not installed; `vite: not found`.
- Dependency installation: **BLOCKED** — npm reported an esbuild/Vite peer dependency conflict.
- Automated tests: **MISSING**.

## Feature classification

| Area | Classification | Evidence |
|---|---|---|
| Public website UI | PARTIAL | Implemented UI but no real routes or server rendering |
| Business registration UI | MOCK | Writes demo business to browser `localStorage` |
| Login/logout | MISSING | No credentials or sessions |
| Super Admin access | MOCK | Any visitor can choose Super Admin in the role switcher |
| Business owner access | MOCK | Any visitor can open any business dashboard |
| Business ownership | MISSING | No users or membership relationship |
| Tenant isolation | MISSING | All data is global in browser state |
| PostgreSQL | MISSING | No database package, schema, or connection |
| API endpoints | MISSING | No source API/server implementation |
| Public menu routing | PARTIAL | Public menu exists only in React state and ignores `/m/:slug` |
| Unknown slug handling | MISSING | It silently falls back to the first business |
| Menu CRUD | MOCK | Browser-only mutations |
| Category CRUD | MOCK | Browser-only mutations |
| Product availability | MOCK | Browser-only mutation |
| QR value | PARTIAL | Generates a real SVG encoding a hardcoded public URL shape |
| QR PNG/SVG download | PARTIAL | SVG is visible, but no download implementation was found |
| Multilingual menu | PARTIAL | English, Amharic, and Oromo fields exist; interface text is only partially centralized |
| WhatsApp ordering | PARTIAL | Static WhatsApp link exists, no prepared cart/message workflow |
| Premium cart/orders | MISSING | No cart or order model |
| Subscription access enforcement | MISSING | Subscription state is browser data and no backend checks it |
| Manual AMAL payment verification | MISSING | No payment record model or verification workflow |
| Support tickets | MOCK | Browser-only state |
| Audit logs | MOCK | Browser-generated records |
| Platform statistics | MOCK | Hardcoded and locally calculated demo values |
| Password reset | MISSING | Not implemented |
| File uploads | MISSING | Only external image/video URLs |
| Accessibility | PARTIAL | Semantic controls exist but no accessibility audit or consistent dialogs/labels |
| SEO/public metadata | PARTIAL | Static homepage metadata only; no route-specific metadata |
| Tests | MISSING | No test files or test runner |
| Backup strategy | MISSING | No database or runbook |

## Critical defects

1. **Authentication bypass:** `setRole('admin')` and `setRole('business')` expose protected experiences with no credentials or server verification.
2. **Cross-tenant access:** The business selector exposes every browser-local business; no membership or ownership check exists.
3. **Browser-authoritative database:** Editing `localStorage` changes all menu and admin data; data is neither validated nor server-authoritative.
4. **Demo fallback:** `PublicMenuView` resolves unknown IDs with `businesses[0]`, violating required slug behavior.
5. **Unverified public API surface:** No public/private API separation exists.
6. **Hardcoded statistics and revenue:** Views, QR scans, favorites, and MRR are demonstration values.
7. **No account lifecycle:** Registration is active immediately, has no user, password, status, approval, or reset flow.
8. **No route isolation:** `/m/<slug>` is not implemented.
9. **No real QR download:** QR is a visual SVG only.
10. **Unreliable dependencies:** package versions conflict under npm before application startup.
11. **External image content:** Public UI depends on third-party Unsplash/Mixkit resources.
12. **No test evidence:** There is no unit, integration, authorization, tenant, QR, or browser QA coverage.

## Prioritized implementation plan

1. Resolve dependency/toolchain configuration and establish test/build scripts.
2. Add Express APIs with Zod validation, cookie sessions, bcrypt passwords, CSRF protection, secure headers, and server-side role verification.
3. Add PostgreSQL schema and migrations for users, roles, memberships, businesses, categories, products, translations, subscriptions, payments, QR codes, audit logs, and settings.
4. Replace browser role switching with protected server-backed authentication and route guards.
5. Implement `/m/:slug` public menu handling with active/pending/suspended states and correct unavailable pages.
6. Implement tenant-authorized category/product/profile CRUD and real QR PNG/SVG downloads.
7. Implement Standard WhatsApp order composition and prepare gated Premium order tables.
8. Implement admin approval/suspension and manual subscription verification.
9. Add unit, integration, tenant-isolation, QR, accessibility, and browser tests.
10. Prepare deployment documentation and pilot checklist without provisioning paid infrastructure.

## Infrastructure and cost blockers

- **PostgreSQL provider:** credential/connection and approval unavailable.
- **Hosting/domain:** `amal.et` DNS, TLS, and deployment credentials unavailable.
- **Paid infrastructure:** no paid service should be provisioned without approval.
- **Payment services:** AMAL should use manual verification; no customer payment gateway is required for MVP.
- **File storage:** provider and credentials unavailable; external image URLs may remain temporary for UI only.

## Audit classification

**NOT READY**

## Implementation progress

### Foundation implemented

- React/Vite application dependency conflict resolved by updating esbuild.
- Express HTTP API added with secure headers and origin validation.
- PostgreSQL schema and migration runner added.
- bcrypt password registration and login implemented.
- Opaque server-side sessions implemented with hashed session cookies.
- Password reset request/confirmation and session revocation implemented.
- Server-side role checks and business membership checks added.
- Public menu route serves active-business data only and returns 404 for missing/inactive slugs.
- PNG and SVG QR generation added for authorized businesses.
- Registration, login, public discovery, protected dashboard routes, and admin status actions are wired to API calls.
- Hardcoded demo data and the browser-authoritative `mockData.ts` store were removed.
- Hardcoded subscription prices and fake MRR were removed.

### Database implementation status

`server/migrations/001_initial.sql` creates users, roles, memberships, businesses, categories, products, subscriptions, manual payments, audit logs, sessions, password-reset tokens, and QR records with foreign keys and indexes.

PostgreSQL migration execution is **BLOCKED** because no `DATABASE_URL` or PostgreSQL service is available in the repository environment.

### Remaining blockers

- Real PostgreSQL integration and migration verification require credentials and an approved database host.
- Live end-to-end authentication, registration, and tenant-isolation tests require a running PostgreSQL instance.
- Public menu media/storage, real image upload authorization, and production domain/TLS are not provisioned.
- Full category/product update/delete, profile updates, support tickets, subscription payment verification, and order workflows remain to be completed.
- Production performance/accessibility evidence and browser responsive testing are not complete.
- Password reset delivery has not been integrated with an email provider.
- PostgreSQL Row-Level Security should be enabled with provider-specific connection roles in a production database deployment.

### Automated test results

- 6/6 Vitest/Supertest server security tests passed.
- TypeScript check passed.
- Production Vite build passed.
- PostgreSQL 16 migration passed against a local Docker database.
- Live PostgreSQL registration, login, session, admin activation, category, product, public menu, and SVG QR flows passed.
- Live cross-tenant access test returned 403.
- Live unauthenticated protected API test returned 401.
- Live normal-owner access to Super Admin API returned 403.
- Live unknown slug test returned 404.
- Public menu response verified to contain no business, category, or product database UUIDs.
- Browser responsive, accessibility, and performance tests were not run.

### Commercial classification

**DEVELOPMENT READY** — the repository now has a server-backed foundation and initial tenant/security controls, but is not pilot ready until PostgreSQL is connected, remaining CRUD flows are completed, and live end-to-end QA passes.


## Additional verified work — 2026-12-16

- Added an owner-only business profile PATCH endpoint.
- Connected the business profile editor to the API; edits are staged locally and saved explicitly rather than sending a request on every keystroke.
- Manager access to owner-only profile changes is rejected by the API.
- Added two profile authorization/update regression tests.
- Latest test suite now contains 18 Vitest/Supertest tests.
- GitHub Actions run #77 passed TypeScript validation, all tests, and the Vite production build for commit `427059e298ae0da3f2d1662fa8dced64fe08243a`.
- GitHub Actions run #79 also passed on the audit-report update: TypeScript validation, all 18 tests, and the production build succeeded.


## Public QR menu data-flow verification — 2026-12-16

- Corrected the public menu API to return stable category and product IDs, including each product's category ID.
- Added an explicit business-ID predicate to the category/product join, preserving tenant scoping at query level.
- Corrected the public client mapping to use the business slug consistently as its public business key and to retain the database category/product IDs. This fixes category filtering and product-to-category association on `/m/<slug>`.
- Added a regression test that verifies stable IDs and the tenant-scoped join predicate.
- GitHub Actions run #87 passed TypeScript validation, all 19 Vitest/Supertest tests, and the Vite production build for commit `e6222a372ab10e57a346d1aa1d4962a2f7dfe24b`.
- This is code-level/CI verification only; live PostgreSQL and browser-based QR scan acceptance testing remain outstanding.


## Isolated Neon staging verification — 2026-12-16

- Created the non-default, non-primary Neon branch `amal-staging` (`br-broad-moon-awxhzov2`) from production branch `br-plain-glade-awij5ll6`. Production was not modified.
- Created a dedicated staging read-write compute endpoint at the minimum 0.25 CU size. No paid plan or production compute setting was changed; endpoint is configured for automatic scale-to-zero by the account defaults.
- Applied migrations `001_initial.sql`, `002_login_attempt_limits.sql`, and `003_tenant_safe_menu_categories.sql` to the staging branch only.
- Verified application tables, login-attempt limits table, tenant-aware composite unique index, and tenant-aware product/category foreign key.
- Ran a staging database smoke test: valid same-business product/category insert succeeded; cross-business category assignment was rejected by the foreign key; all smoke-test rows were cleaned up.
- Verified zero leftover smoke-test businesses/products and confirmed the tenant-aware FK remains installed.
- Live PostgreSQL staging smoke test passed. This does not constitute full application end-to-end, browser, RLS, or production verification.
- Staging compute is a resource that may consume the account's included Free-plan allowance. Monitor usage; do not upgrade or incur paid usage without explicit approval.
- Production Neon branch remains untouched. PR #2 remains draft and unmerged; `main` remains unchanged.

- After the smoke test, the staging compute endpoint was explicitly suspended; its current state is `idle`. The staging branch remains ready and the database schema/data are preserved.


## Password-reset delivery implementation — 2026-12-16

- Replaced development-only reset-token logging with a Resend email delivery integration using the provider's HTTPS API.
- Reset tokens remain random, single-use, SHA-256 hashed in PostgreSQL, and expire after 30 minutes.
- A new reset request revokes previous unused reset tokens for that user.
- Failed email delivery removes the newly created token; no reset token is written to logs.
- The reset endpoint keeps the same public response for known and unknown accounts.
- When email credentials or an HTTPS application URL are not configured, no unusable reset token is created. The endpoint remains safe but password reset is not operational until the email provider settings are supplied.
- Added automated tests for configured delivery and the unconfigured-provider behavior.
- GitHub Actions run 49658271635 passed TypeScript validation, all 21 Vitest/Supertest tests, and the Vite production build. Dependency audit reported zero vulnerabilities for this run.
- Required environment values: `RESET_EMAIL_API_KEY`, `RESET_EMAIL_FROM`, and HTTPS `APP_URL`. The email provider/domain must be configured and verified by the project owner before sending real mail.


## Automated real-PostgreSQL integration pipeline — 2026-12-16

- GitHub Actions now starts an ephemeral PostgreSQL 16 service container for CI, applies migrations 001–003, and runs the app's Express API against a real PostgreSQL connection.
- Added seven live integration tests covering public menu tenant data, private-field exclusion, cross-tenant read denial, manager menu writes, staff write denial, cross-tenant category assignment rejection, persistent login/session creation, and separation of Super Admin endpoints.
- The integration suite is skipped safely in developer environments where `DATABASE_URL` is not set; CI always supplies an isolated throwaway PostgreSQL database.
- GitHub Actions run 49658541895 passed: TypeScript validation, all 28 tests across the unit and real-PostgreSQL suites, all three migrations, production frontend build, and dependency audit (zero reported vulnerabilities).
- The PostgreSQL service container is ephemeral and is stopped at the end of the CI job. No Neon production data or credentials are used by CI.


## PostgreSQL Row-Level Security — 2026-12-16

- Added migration `004_tenant_row_level_security.sql` with 23 policies across businesses, business memberships, menu categories, menu products, subscriptions, subscription payments, audit logs, and QR codes.
- Added transaction-local database identity context (`amal.user_id`, `amal.is_super_admin`) and one checked-out PostgreSQL connection per API request. Requests commit/rollback and release the same connection after the response, preventing pooled-connection identity leakage.
- Registration now binds pending business ownership to the registering user before creating the owner membership and default Standard subscription.
- Added a separate `MIGRATION_DATABASE_URL` option. The web server uses the non-owner application `DATABASE_URL`; the migration runner can use a separate owner credential.
- CI creates an isolated `amal_app` role with `NOSUPERUSER NOBYPASSRLS`, applies migrations to ephemeral PostgreSQL 16, and runs the API/integration suite through that role.
- Added integration checks for unscoped tenant reads and attempted cross-business membership escalation.
- GitHub Actions run 49660731370 passed: TypeScript validation, all 30 tests (21 unit/security + 9 PostgreSQL integration), migrations 001–004, production frontend build, and dependency audit (zero reported vulnerabilities).
- Applied migration 004 to the isolated Neon staging branch `amal-staging` (`br-broad-moon-awxhzov2`) only. Created a least-privilege `amal_app` role on staging; verified `rolsuper=false`, `rolbypassrls=false`, `rolcreaterole=false`, and `rolcreatedb=false`.
- Live staging role checks verified that the owner sees its own tenant, cannot see a suspended second tenant or its menu category, can write within its own tenant, and cannot grant itself membership in the second tenant.
- All temporary staging test rows were deleted and verified absent. Staging compute `ep-green-frog-awp69uo1` was suspended after verification (state: idle).
- Production Neon was not changed. The staging `amal_app` credential is not wired into any deployment.

**RLS status: implemented and verified in ephemeral CI PostgreSQL and isolated Neon staging using a non-owner, NOBYPASSRLS role. Production rollout still requires separate owner approval and production runtime credentials.**


## Tenant membership policy hardening — 2026-12-16

- Added migration `005_tenant_membership_policy_hardening.sql`.
- Business owners can add manager/staff memberships and change manager/staff roles, but cannot promote a member to owner or delete the owner membership. Super Admin retains platform-level override.
- Cross-business membership grants are denied at the database policy layer.
- Staff can access menu content but cannot read business audit logs or QR management records; managers and owners can access those operational records.
- Added live PostgreSQL integration coverage for owner staff invitations, blocked ownership escalation, blocked cross-tenant membership grants, and preservation of the owner membership.
- GitHub Actions run 49661303958 passed: TypeScript validation, all 31 tests (21 unit/security + 10 live PostgreSQL integration), migrations 001–005, production frontend build, and dependency audit (zero reported vulnerabilities).
- Applied migration 005 to the Neon staging branch only. Live staging role checks confirmed staff cannot read audit logs or QR records, managers can, owners can invite staff, cross-tenant grants and ownership escalation are rejected, and the owner membership cannot be deleted by its owner.
- Staging test users, businesses, categories, audit records, and QR rows were removed and verified absent. The staging compute was suspended (idle).

**Tenant RLS and membership hardening: verified in CI and Neon staging. Production remains unchanged and requires a separately approved rollout.**


- Reconciled the isolated Neon staging `schema_migrations` ledger with exact SHA-256 checksums for migrations 001–005, so subsequent migration-runner executions recognize the verified schema state and reject altered applied files.

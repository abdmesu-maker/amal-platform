# AMAL Commercial Subscription Policy

**Status:** Founder decision — authoritative product and engineering requirement.

## 1. No free subscription

AMAL does not offer a free subscription tier, free-forever plan, or permanently free Standard access. Every business subscription is paid.

Business registration, account creation, or a public QR menu must not be interpreted as a free subscription entitlement. Any temporary evaluation or trial would require a separate explicit founder decision and must not be introduced by default.

## 2. Paid tiers

| Tier | Positioning | Commercial status |
|---|---|---|
| Standard | Digital Business Presence | Paid |
| Premium | Customer Growth and Sales | Paid |
| Premium++ | Complete Business Operating System | Paid |

Do not invent ETB prices, discounts, billing periods, or feature limits. These must be configured from approved commercial terms. Keep a business's selected tier, subscription status, paid-through date, and entitlement checks explicit and server-enforced.

## 3. Payment and activation

1. Business owner selects a paid tier and billing period.
2. AMAL displays only the approved price and the business's supported Ethiopian payment instructions.
3. Owner submits transaction reference and optional supporting evidence.
4. The request remains pending and the current entitlement does not change.
5. An authorized Super Admin independently checks the transaction against the relevant provider/bank record.
6. The administrator records a meaningful review note and explicit verification attestation.
7. Only successful independent verification activates or renews the paid tier.
8. Rejection leaves the paid tier inactive or unchanged and records the reason.

A screenshot, uploaded image, or user declaration alone is not independent verification. Duplicate provider references must not be accepted. All submissions, reviews, renewals and changes must be audit logged.

## 4. Access and expiry

Paid feature access must be checked server-side, not merely hidden in the UI. Expired, unpaid, suspended, or pending subscriptions must not retain paid entitlements. Define a deliberate grace-period policy only after founder approval; do not invent one.

## 5. Payment separation

AMAL subscription payments are distinct from customer payments for food/hospitality orders. AMAL does not collect, hold, process, or settle customer order payments; customers pay businesses directly.

## 6. Engineering acceptance criteria

- No free plan or automatic free Standard activation.
- New businesses cannot receive paid entitlements before verified payment.
- Subscription tier and status defaults are safe and explicit.
- Every paid endpoint and feature performs server-side entitlement checks.
- Only authorized administrators can approve payment evidence.
- Payment approval is atomic with subscription activation and audit logging.
- Failed, duplicate, rejected, or concurrent reviews cannot activate twice.
- Tests cover unpaid, pending, verified, rejected, expired, suspended and cross-tenant cases.
- Prices are configuration-driven and cannot be supplied arbitrarily by a client to determine plan entitlements.

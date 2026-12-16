-- Retire legacy free-Standard activations created by migration 007.
-- Preserve Standard subscriptions only when a matching payment was independently verified.
UPDATE subscriptions AS s
SET status = 'pending',
    updated_at = now()
WHERE s.tier = 'STANDARD'
  AND s.status = 'active'
  AND NOT EXISTS (
    SELECT 1
    FROM subscription_payments AS p
    WHERE p.business_id = s.business_id
      AND p.requested_tier = 'STANDARD'
      AND p.status = 'verified'
  );

-- Public menu and guest checkout may check only whether a business has a current paid entitlement.
-- Do not expose subscription rows for pending, expired, or otherwise inactive plans.
DROP POLICY IF EXISTS subscriptions_select_public_paid_entitlement ON subscriptions;
CREATE POLICY subscriptions_select_public_paid_entitlement ON subscriptions
  FOR SELECT
  USING (status = 'active' AND expires_at IS NOT NULL AND expires_at > now());

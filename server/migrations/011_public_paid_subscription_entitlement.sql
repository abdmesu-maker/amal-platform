-- Public menu and guest checkout may check only whether a business has a current paid entitlement.
-- Do not expose subscription rows for pending, expired, or otherwise inactive plans.
DROP POLICY IF EXISTS subscriptions_select_public_paid_entitlement ON subscriptions;
CREATE POLICY subscriptions_select_public_paid_entitlement ON subscriptions
  FOR SELECT
  USING (status = 'active' AND expires_at IS NOT NULL AND expires_at > now());

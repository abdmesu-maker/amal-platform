-- Paid AMAL plan requests are reviewed manually. Evidence uploads never activate a plan.
ALTER TABLE subscription_payments
  ADD COLUMN IF NOT EXISTS requested_tier varchar(16) NOT NULL DEFAULT 'PREMIUM',
  ADD COLUMN IF NOT EXISTS period_months smallint NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS admin_note text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'subscription_payments_requested_tier_check'
  ) THEN
    ALTER TABLE subscription_payments
      ADD CONSTRAINT subscription_payments_requested_tier_check
      CHECK (requested_tier IN ('PREMIUM', 'PREMIUM++'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'subscription_payments_period_months_check'
  ) THEN
    ALTER TABLE subscription_payments
      ADD CONSTRAINT subscription_payments_period_months_check
      CHECK (period_months BETWEEN 1 AND 12);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_subscription_payments_review_queue
  ON subscription_payments(status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_verified_subscription_payment_reference
  ON subscription_payments(lower(provider), lower(reference))
  WHERE status = 'verified' AND provider IS NOT NULL AND reference IS NOT NULL;

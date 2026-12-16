-- Standard is a paid tier. All plan activation requires independent payment verification.
DO $$
DECLARE constraint_record record;
BEGIN
  FOR constraint_record IN
    SELECT c.conname FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = current_schema() AND t.relname = 'subscription_payments'
      AND c.contype = 'c' AND pg_get_constraintdef(c.oid) ILIKE '%requested_tier%'
  LOOP
    EXECUTE format('ALTER TABLE subscription_payments DROP CONSTRAINT %I', constraint_record.conname);
  END LOOP;
END $$;
ALTER TABLE subscription_payments ADD CONSTRAINT subscription_payments_requested_tier_check CHECK (requested_tier IN ('STANDARD', 'PREMIUM', 'PREMIUM++'));

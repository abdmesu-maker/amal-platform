-- Count real public menu requests and visits originating from generated QR codes.
-- No customer identity or personal data is stored.
CREATE TABLE IF NOT EXISTS menu_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  event_type varchar(16) NOT NULL CHECK (event_type IN ('menu_view','qr_scan')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_menu_analytics_business_created
  ON menu_analytics_events(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_menu_analytics_business_type_created
  ON menu_analytics_events(business_id, event_type, created_at DESC);

ALTER TABLE menu_analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS menu_analytics_insert_public_active ON menu_analytics_events;
CREATE POLICY menu_analytics_insert_public_active ON menu_analytics_events
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM businesses b
      JOIN subscriptions s ON s.business_id=b.id
      WHERE b.id=menu_analytics_events.business_id
        AND s.business_id=menu_analytics_events.business_id
        AND b.status='active'
        AND s.status='active'
        AND s.expires_at > now()
    )
  );

DROP POLICY IF EXISTS menu_analytics_select_business_admin ON menu_analytics_events;
CREATE POLICY menu_analytics_select_business_admin ON menu_analytics_events
  FOR SELECT USING (
    amal_private.has_business_role(business_id, ARRAY['owner','manager']::text[])
    OR amal_private.is_super_admin()
  );

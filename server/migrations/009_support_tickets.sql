CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES users(id),
  subject varchar(180) NOT NULL,
  message varchar(5000) NOT NULL,
  priority varchar(16) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  status varchar(24) NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved')),
  admin_response varchar(5000),
  assigned_to uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_business_created
  ON support_tickets(business_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status_priority
  ON support_tickets(status,priority,created_at DESC);

ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS support_tickets_select_member_admin ON support_tickets;
CREATE POLICY support_tickets_select_member_admin ON support_tickets
  FOR SELECT USING (
    amal_private.has_business_role(business_id)
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS support_tickets_insert_member ON support_tickets;
CREATE POLICY support_tickets_insert_member ON support_tickets
  FOR INSERT WITH CHECK (
    created_by=amal_private.current_user_id()
    AND amal_private.has_business_role(business_id)
  );

DROP POLICY IF EXISTS support_tickets_update_admin ON support_tickets;
CREATE POLICY support_tickets_update_admin ON support_tickets
  FOR UPDATE USING (amal_private.is_super_admin())
  WITH CHECK (amal_private.is_super_admin());

DROP POLICY IF EXISTS support_tickets_delete_admin ON support_tickets;
CREATE POLICY support_tickets_delete_admin ON support_tickets
  FOR DELETE USING (amal_private.is_super_admin());

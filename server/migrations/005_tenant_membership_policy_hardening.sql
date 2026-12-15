-- Tighten tenant membership administration and sensitive operational records.
DROP POLICY IF EXISTS memberships_insert_self_or_admin ON business_memberships;
CREATE POLICY memberships_insert_self_or_admin ON business_memberships
  FOR INSERT WITH CHECK (
    (
      user_id = amal_private.current_user_id()
      AND role = 'owner'
      AND EXISTS (
        SELECT 1 FROM businesses b
        WHERE b.id = business_id
          AND b.created_by_user_id = amal_private.current_user_id()
      )
    )
    OR (
      role IN ('manager','staff')
      AND amal_private.has_business_role(business_id, ARRAY['owner']::text[])
    )
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS memberships_update_owner_or_admin ON business_memberships;
CREATE POLICY memberships_update_owner_or_admin ON business_memberships
  FOR UPDATE USING (
    (role IN ('manager','staff') AND amal_private.has_business_role(business_id, ARRAY['owner']::text[]))
    OR amal_private.is_super_admin()
  )
  WITH CHECK (
    (role IN ('manager','staff') AND amal_private.has_business_role(business_id, ARRAY['owner']::text[]))
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS memberships_delete_owner_or_admin ON business_memberships;
CREATE POLICY memberships_delete_owner_or_admin ON business_memberships
  FOR DELETE USING (
    (role IN ('manager','staff') AND amal_private.has_business_role(business_id, ARRAY['owner']::text[]))
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS audit_logs_select_member_admin ON audit_logs;
CREATE POLICY audit_logs_select_member_admin ON audit_logs
  FOR SELECT USING (
    actor_user_id = amal_private.current_user_id()
    OR (business_id IS NOT NULL AND amal_private.has_business_role(business_id, ARRAY['owner','manager']::text[]))
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS qr_codes_select_member ON qr_codes;
CREATE POLICY qr_codes_select_member ON qr_codes
  FOR SELECT USING (
    amal_private.has_business_role(business_id, ARRAY['owner','manager']::text[])
    OR amal_private.is_super_admin()
  );

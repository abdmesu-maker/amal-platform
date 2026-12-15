-- AMAL tenant isolation at the PostgreSQL boundary.
-- The application connects with a dedicated non-owner, NOBYPASSRLS role.
CREATE SCHEMA IF NOT EXISTS amal_private;

CREATE OR REPLACE FUNCTION amal_private.current_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('amal.user_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION amal_private.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(current_setting('amal.is_super_admin', true), 'false') = 'true'
$$;

CREATE OR REPLACE FUNCTION amal_private.has_business_role(target_business_id uuid, allowed_roles text[] DEFAULT ARRAY['owner','manager','staff']::text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT amal_private.is_super_admin() OR EXISTS (
    SELECT 1
    FROM public.business_memberships bm
    WHERE bm.business_id = target_business_id
      AND bm.user_id = amal_private.current_user_id()
      AND bm.role = ANY(allowed_roles)
  )
$$;

REVOKE ALL ON SCHEMA amal_private FROM PUBLIC;
GRANT USAGE ON SCHEMA amal_private TO PUBLIC;
REVOKE ALL ON FUNCTION amal_private.current_user_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION amal_private.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION amal_private.has_business_role(uuid, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION amal_private.current_user_id() TO PUBLIC;
GRANT EXECUTE ON FUNCTION amal_private.is_super_admin() TO PUBLIC;
GRANT EXECUTE ON FUNCTION amal_private.has_business_role(uuid, text[]) TO PUBLIC;

-- Business membership is the source of tenant authorization.
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS created_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS businesses_select_tenant_or_public ON businesses;
CREATE POLICY businesses_select_tenant_or_public ON businesses
  FOR SELECT USING (
    status = 'active'
    OR created_by_user_id = amal_private.current_user_id()
    OR amal_private.has_business_role(id)
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS businesses_insert_authenticated ON businesses;
CREATE POLICY businesses_insert_authenticated ON businesses
  FOR INSERT WITH CHECK (created_by_user_id = amal_private.current_user_id() OR amal_private.is_super_admin());

DROP POLICY IF EXISTS businesses_update_owner ON businesses;
CREATE POLICY businesses_update_owner ON businesses
  FOR UPDATE USING (amal_private.has_business_role(id, ARRAY['owner']::text[]))
  WITH CHECK (amal_private.has_business_role(id, ARRAY['owner']::text[]));

DROP POLICY IF EXISTS businesses_update_admin ON businesses;
CREATE POLICY businesses_update_admin ON businesses
  FOR UPDATE USING (amal_private.is_super_admin())
  WITH CHECK (amal_private.is_super_admin());

DROP POLICY IF EXISTS businesses_delete_admin ON businesses;
CREATE POLICY businesses_delete_admin ON businesses
  FOR DELETE USING (amal_private.is_super_admin());

DROP POLICY IF EXISTS memberships_select_self_owner_admin ON business_memberships;
CREATE POLICY memberships_select_self_owner_admin ON business_memberships
  FOR SELECT USING (
    user_id = amal_private.current_user_id()
    OR amal_private.is_super_admin()
    OR amal_private.has_business_role(business_id, ARRAY['owner']::text[])
  );

DROP POLICY IF EXISTS memberships_insert_self_or_admin ON business_memberships;
CREATE POLICY memberships_insert_self_or_admin ON business_memberships
  FOR INSERT WITH CHECK (
    (
      user_id = amal_private.current_user_id()
      AND EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_id AND b.created_by_user_id = amal_private.current_user_id())
    )
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS memberships_update_owner_or_admin ON business_memberships;
CREATE POLICY memberships_update_owner_or_admin ON business_memberships
  FOR UPDATE USING (
    amal_private.has_business_role(business_id, ARRAY['owner']::text[])
    OR amal_private.is_super_admin()
  ) WITH CHECK (
    amal_private.has_business_role(business_id, ARRAY['owner']::text[])
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS memberships_delete_owner_or_admin ON business_memberships;
CREATE POLICY memberships_delete_owner_or_admin ON business_memberships
  FOR DELETE USING (
    amal_private.has_business_role(business_id, ARRAY['owner']::text[])
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS categories_select_public_or_member ON menu_categories;
CREATE POLICY categories_select_public_or_member ON menu_categories
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_id AND b.status = 'active')
    OR amal_private.has_business_role(business_id)
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS categories_write_manager ON menu_categories;
CREATE POLICY categories_write_manager ON menu_categories
  FOR ALL USING (amal_private.has_business_role(business_id, ARRAY['owner','manager']::text[]))
  WITH CHECK (amal_private.has_business_role(business_id, ARRAY['owner','manager']::text[]));

DROP POLICY IF EXISTS products_select_public_or_member ON menu_products;
CREATE POLICY products_select_public_or_member ON menu_products
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_id AND b.status = 'active')
    OR amal_private.has_business_role(business_id)
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS products_write_manager ON menu_products;
CREATE POLICY products_write_manager ON menu_products
  FOR ALL USING (amal_private.has_business_role(business_id, ARRAY['owner','manager']::text[]))
  WITH CHECK (amal_private.has_business_role(business_id, ARRAY['owner','manager']::text[]));

DROP POLICY IF EXISTS subscriptions_select_owner_admin ON subscriptions;
CREATE POLICY subscriptions_select_owner_admin ON subscriptions
  FOR SELECT USING (amal_private.has_business_role(business_id, ARRAY['owner']::text[]) OR amal_private.is_super_admin());

DROP POLICY IF EXISTS subscriptions_write_admin ON subscriptions;
CREATE POLICY subscriptions_write_admin ON subscriptions
  FOR ALL USING (amal_private.is_super_admin())
  WITH CHECK (amal_private.is_super_admin());

DROP POLICY IF EXISTS subscriptions_insert_standard_owner ON subscriptions;
CREATE POLICY subscriptions_insert_standard_owner ON subscriptions
  FOR INSERT WITH CHECK (
    tier = 'STANDARD'
    AND status = 'pending'
    AND amal_private.has_business_role(business_id, ARRAY['owner']::text[])
  );

DROP POLICY IF EXISTS subscription_payments_select_owner_admin ON subscription_payments;
CREATE POLICY subscription_payments_select_owner_admin ON subscription_payments
  FOR SELECT USING (amal_private.has_business_role(business_id, ARRAY['owner']::text[]) OR amal_private.is_super_admin());

DROP POLICY IF EXISTS subscription_payments_insert_owner ON subscription_payments;
CREATE POLICY subscription_payments_insert_owner ON subscription_payments
  FOR INSERT WITH CHECK (
    (amal_private.has_business_role(business_id, ARRAY['owner']::text[]) AND submitted_by = amal_private.current_user_id())
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS subscription_payments_update_admin ON subscription_payments;
CREATE POLICY subscription_payments_update_admin ON subscription_payments
  FOR UPDATE USING (amal_private.is_super_admin())
  WITH CHECK (amal_private.is_super_admin());

DROP POLICY IF EXISTS audit_logs_select_member_admin ON audit_logs;
CREATE POLICY audit_logs_select_member_admin ON audit_logs
  FOR SELECT USING (
    actor_user_id = amal_private.current_user_id()
    OR (business_id IS NOT NULL AND amal_private.has_business_role(business_id))
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS audit_logs_insert_actor ON audit_logs;
CREATE POLICY audit_logs_insert_actor ON audit_logs
  FOR INSERT WITH CHECK (
    actor_user_id = amal_private.current_user_id()
    OR amal_private.is_super_admin()
  );

DROP POLICY IF EXISTS qr_codes_select_member ON qr_codes;
CREATE POLICY qr_codes_select_member ON qr_codes
  FOR SELECT USING (amal_private.has_business_role(business_id));

DROP POLICY IF EXISTS qr_codes_insert_manager ON qr_codes;
CREATE POLICY qr_codes_insert_manager ON qr_codes
  FOR INSERT WITH CHECK (
    amal_private.has_business_role(business_id, ARRAY['owner','manager']::text[])
    AND created_by = amal_private.current_user_id()
  );

-- Application connections must not own these tables and must not have BYPASSRLS.
-- Never grant these permissions to the general PUBLIC role.

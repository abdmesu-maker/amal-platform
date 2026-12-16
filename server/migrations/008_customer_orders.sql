-- Customer ordering, immutable price snapshots, and token-based guest tracking.
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  order_number bigint GENERATED ALWAYS AS IDENTITY,
  customer_name varchar(120) NOT NULL,
  customer_phone varchar(32) NOT NULL,
  order_type varchar(16) NOT NULL CHECK (order_type IN ('pickup','dine_in')),
  table_number varchar(32),
  customer_notes varchar(500),
  status varchar(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','rejected','preparing','ready','completed','cancelled')),
  currency varchar(3) NOT NULL DEFAULT 'ETB' CHECK (currency='ETB'),
  subtotal_etb numeric(12,2) NOT NULL CHECK (subtotal_etb >= 0),
  total_etb numeric(12,2) NOT NULL CHECK (total_etb >= 0),
  tracking_token_hash varchar(64) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, order_number),
  CHECK ((order_type='dine_in') OR table_number IS NULL)
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  product_id uuid REFERENCES menu_products(id) ON DELETE SET NULL,
  product_name jsonb NOT NULL,
  unit_price_etb numeric(12,2) NOT NULL CHECK (unit_price_etb >= 0),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 50),
  line_total_etb numeric(12,2) NOT NULL CHECK (line_total_etb >= 0),
  item_notes varchar(250),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE menu_products ADD CONSTRAINT menu_products_business_id_id_key UNIQUE (business_id,id);
ALTER TABLE order_items ADD CONSTRAINT order_items_product_tenant_fk
  FOREIGN KEY (business_id,product_id) REFERENCES menu_products(business_id,id) ON DELETE SET NULL (product_id);

CREATE INDEX IF NOT EXISTS idx_orders_business_created ON orders(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_business_status ON orders(business_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

CREATE OR REPLACE FUNCTION amal_private.order_tracking_hash()
RETURNS text LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('amal.order_tracking_hash', true), '')
$$;
REVOKE ALL ON FUNCTION amal_private.order_tracking_hash() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION amal_private.order_tracking_hash() TO PUBLIC;

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS orders_insert_public_active_business ON orders;
CREATE POLICY orders_insert_public_active_business ON orders
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM businesses b WHERE b.id=business_id AND b.status='active')
  );

DROP POLICY IF EXISTS orders_select_business_or_tracking ON orders;
CREATE POLICY orders_select_business_or_tracking ON orders
  FOR SELECT USING (
    amal_private.has_business_role(business_id)
    OR tracking_token_hash=amal_private.order_tracking_hash()
  );

DROP POLICY IF EXISTS orders_update_business_operator ON orders;
CREATE POLICY orders_update_business_operator ON orders
  FOR UPDATE USING (amal_private.has_business_role(business_id, ARRAY['owner','manager','staff']::text[]))
  WITH CHECK (amal_private.has_business_role(business_id, ARRAY['owner','manager','staff']::text[]));

DROP POLICY IF EXISTS order_items_insert_public_active_order ON order_items;
CREATE POLICY order_items_insert_public_active_order ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders o JOIN businesses b ON b.id=o.business_id
      WHERE o.id=order_id AND o.business_id=order_items.business_id AND b.status='active'
    )
  );

DROP POLICY IF EXISTS order_items_select_business_or_tracking ON order_items;
CREATE POLICY order_items_select_business_or_tracking ON order_items
  FOR SELECT USING (
    amal_private.has_business_role(business_id)
    OR EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id=order_id AND o.tracking_token_hash=amal_private.order_tracking_hash()
    )
  );

-- No public update/delete policies: customers cannot alter submitted orders.

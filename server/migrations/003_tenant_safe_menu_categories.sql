-- Enforce that a menu product and its category belong to the same tenant.
CREATE UNIQUE INDEX IF NOT EXISTS uq_menu_categories_business_id_id
  ON menu_categories(business_id, id);

DO $$
DECLARE
  category_fk record;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM menu_products p
    JOIN menu_categories c ON c.id = p.category_id
    WHERE p.business_id <> c.business_id
  ) THEN
    RAISE EXCEPTION 'Cannot add tenant-safe menu category constraint: cross-business product/category references already exist';
  END IF;

  -- Replace the original category-only cascading FK with a tenant-aware restrictive FK.
  FOR category_fk IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'menu_products'::regclass
      AND confrelid = 'menu_categories'::regclass
      AND contype = 'f'
  LOOP
    EXECUTE format('ALTER TABLE menu_products DROP CONSTRAINT %I', category_fk.conname);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_menu_products_business_category'
      AND conrelid = 'menu_products'::regclass
  ) THEN
    ALTER TABLE menu_products
      ADD CONSTRAINT fk_menu_products_business_category
      FOREIGN KEY (business_id, category_id)
      REFERENCES menu_categories(business_id, id)
      ON DELETE RESTRICT;
  END IF;
END
$$;

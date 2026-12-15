-- Enforce that a menu product and its category belong to the same tenant.
CREATE UNIQUE INDEX IF NOT EXISTS uq_menu_categories_business_id_id
  ON menu_categories(business_id, id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM menu_products p
    JOIN menu_categories c ON c.id = p.category_id
    WHERE p.business_id <> c.business_id
  ) THEN
    RAISE EXCEPTION 'Cannot add tenant-safe menu category constraint: cross-business product/category references already exist';
  END IF;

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
      ON DELETE CASCADE;
  END IF;
END
$$;

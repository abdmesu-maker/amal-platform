DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'menu_products_promotional_price_not_above_regular'
      AND conrelid = 'menu_products'::regclass
  ) THEN
    ALTER TABLE menu_products
      ADD CONSTRAINT menu_products_promotional_price_not_above_regular
      CHECK (
        promotional_price_etb IS NULL
        OR promotional_price_etb <= price_etb
      ) NOT VALID;
  END IF;
END
$$;

const TENANT_TABLES = [
  'businesses',
  'business_memberships',
  'menu_categories',
  'menu_products',
  'subscriptions',
  'subscription_payments',
  'audit_logs',
  'qr_codes',
  'orders',
  'order_items',
  'support_tickets',
  'menu_analytics_events',
] as const;

type QueryResult = { rows: Array<Record<string, unknown>> };
type Queryable = {
  query: (sql: string, values?: unknown[]) => Promise<QueryResult>;
};

/**
 * Refuse to start the HTTP application with a database role that can bypass
 * tenant isolation. Run this only for the runtime pool, never the migration
 * or test-administration connection.
 */
export async function assertSafeApplicationRole(database: Queryable): Promise<void> {
  const roleResult = await database.query(
    `SELECT current_user AS role_name, r.rolsuper, r.rolbypassrls,
            EXISTS (
              SELECT 1
              FROM pg_class c
              JOIN pg_namespace n ON n.oid = c.relnamespace
              WHERE n.nspname = 'public'
                AND c.relname = ANY($1::text[])
                AND c.relowner = r.oid
            ) AS owns_tenant_tables
     FROM pg_roles r
     WHERE r.rolname = current_user`,
    [TENANT_TABLES],
  );

  const role = roleResult.rows[0];
  if (!role) {
    throw new Error('AMAL database safety check failed: current database role was not found');
  }
  if (role.rolsuper === true || role.rolbypassrls === true || role.owns_tenant_tables === true) {
    throw new Error(
      'AMAL database safety check failed: runtime DATABASE_URL must use a non-owner role without SUPERUSER or BYPASSRLS',
    );
  }

  const rlsResult = await database.query(
    `SELECT c.relname, c.relrowsecurity
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relkind = 'r'
       AND c.relname = ANY($1::text[])`,
    [TENANT_TABLES],
  );

  const enabled = new Set(
    rlsResult.rows
      .filter((row) => row.relrowsecurity === true)
      .map((row) => String(row.relname)),
  );
  const missing = TENANT_TABLES.filter((table) => !enabled.has(table));
  if (missing.length > 0) {
    throw new Error(
      `AMAL database safety check failed: row-level security is not enabled for: ${missing.join(', ')}`,
    );
  }
}

import { describe, expect, it, vi } from 'vitest';
import { assertSafeApplicationRole } from './db-safety';

const tenantTables = [
  'businesses', 'business_memberships', 'menu_categories', 'menu_products',
  'subscriptions', 'subscription_payments', 'audit_logs', 'qr_codes',
  'orders', 'order_items', 'support_tickets', 'menu_analytics_events',
];

function safeDatabase(overrides: Record<string, unknown> = {}, missingRls: string[] = []) {
  const query = vi.fn()
    .mockResolvedValueOnce({
      rows: [{
        role_name: 'amal_app',
        rolsuper: false,
        rolbypassrls: false,
        owns_tenant_tables: false,
        ...overrides,
      }],
    })
    .mockResolvedValueOnce({
      rows: tenantTables
        .filter((name) => !missingRls.includes(name))
        .map((relname) => ({ relname, relrowsecurity: true })),
    });
  return { query };
}

describe('production database safety guard', () => {
  it('accepts a restricted non-owner role when every tenant table has RLS', async () => {
    await expect(assertSafeApplicationRole(safeDatabase())).resolves.toBeUndefined();
  });

  it.each([
    ['superuser', { rolsuper: true }],
    ['BYPASSRLS', { rolbypassrls: true }],
    ['tenant table owner', { owns_tenant_tables: true }],
  ])('rejects a runtime role that is %s', async (_label, role) => {
    await expect(assertSafeApplicationRole(safeDatabase(role))).rejects.toThrow(
      'must use a non-owner role',
    );
  });

  it('rejects startup when a tenant table has RLS disabled', async () => {
    await expect(assertSafeApplicationRole(safeDatabase({}, ['orders']))).rejects.toThrow(
      'row-level security is not enabled for: orders',
    );
  });

  it('rejects startup when the current database role cannot be resolved', async () => {
    const database = { query: vi.fn().mockResolvedValueOnce({ rows: [] }) };
    await expect(assertSafeApplicationRole(database)).rejects.toThrow(
      'current database role was not found',
    );
  });
});

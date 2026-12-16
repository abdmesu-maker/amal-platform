import { describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from './app';

const businessId = '00000000-0000-4000-8000-000000000001';
const operatorId = '00000000-0000-4000-8000-000000000010';
const tokenHash = crypto.createHash('sha256').update('manager-token').digest('hex');

function makePool(role = 'manager') {
  return {
    async query(sql: string, params: any[] = []) {
      if (sql.includes('FROM sessions s JOIN users u')) {
        return params[0] === tokenHash
          ? { rows: [{ id: operatorId, email: 'manager@example.com', name: 'Manager', role: 'business_owner', status: 'active' }], rowCount: 1 }
          : { rows: [], rowCount: 0 };
      }
      if (sql.includes('SELECT set_config')) return { rows: [], rowCount: 1 };
      if (sql.includes('FROM business_memberships')) return { rows: [{ role }], rowCount: 1 };
      if (sql.includes('COUNT(*)::int AS total_orders')) return { rows: [{
        total_orders: 12, completed_orders: 8, pending_orders: 2, cancelled_orders: 2,
        completed_sales_etb: '2450.00', average_completed_order_etb: '306.25',
      }], rowCount: 1 };
      if (sql.includes('FROM menu_analytics_events')) return { rows: [{ menu_views: 23, qr_scans: 14 }], rowCount: 1 };
      if (sql.includes('WITH calendar AS')) return { rows: [
        { date: '2026-12-15', orders: 3, completed_sales_etb: '850.00' },
        { date: '2026-12-16', orders: 2, completed_sales_etb: '600.00' },
      ], rowCount: 2 };
      if (sql.includes('SUM(i.quantity)::int AS quantity_sold')) return { rows: [
        { name: 'Macchiato', quantity_sold: 10, sales_etb: '650.00' },
      ], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
  };
}

describe('AMAL business reports', () => {
  it('returns tenant-authorized order metrics in ETB', async () => {
    const response = await request(createApp(makePool() as any))
      .get(`/api/businesses/${businessId}/reports?days=30`)
      .set('Cookie', 'amal_session=manager-token');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      periodDays: 30,
      currency: 'ETB',
      summary: {
        totalOrders: 12,
        completedOrders: 8,
        pendingOrders: 2,
        cancelledOrders: 2,
        completedSalesETB: 2450,
        averageCompletedOrderETB: 306.25,
        menuViews: 23,
        qrScans: 14,
      },
    });
    expect(response.body.daily).toHaveLength(2);
    expect(response.body.topItems[0]).toMatchObject({ name: 'Macchiato', quantitySold: 10 });
    expect(response.body.definitions.timezone).toBe('Africa/Addis_Ababa');
  });

  it('rejects unsupported reporting periods', async () => {
    const response = await request(createApp(makePool() as any))
      .get(`/api/businesses/${businessId}/reports?days=14`)
      .set('Cookie', 'amal_session=manager-token');
    expect(response.status).toBe(400);
  });

  it('does not expose reports to staff roles', async () => {
    const response = await request(createApp(makePool('staff') as any))
      .get(`/api/businesses/${businessId}/reports`)
      .set('Cookie', 'amal_session=manager-token');
    expect(response.status).toBe(403);
  });
});

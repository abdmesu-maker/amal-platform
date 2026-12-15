import { describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from './app';

const businessId = '00000000-0000-4000-8000-000000000001';
const productId = '00000000-0000-4000-8000-000000000002';
const orderId = '00000000-0000-4000-8000-000000000003';

function sha(value: string) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function makePool() {
  const state: { trackingHash?: string; order?: any; insertedItems: any[] } = { insertedItems: [] };
  const pool = {
    state,
    async query(sql: string, params: any[] = []) {
      if (sql.includes('FROM sessions s JOIN users u')) {
        return params[0] === sha('operator-token')
          ? { rows: [{ id: '00000000-0000-4000-8000-000000000010', email: 'operator@example.com', name: 'Operator', role: 'business_owner', status: 'active' }], rowCount: 1 }
          : { rows: [], rowCount: 0 };
      }
      if (sql.includes('SELECT set_config')) return { rows: [], rowCount: 1 };
      if (sql.includes('FROM business_memberships')) return { rows: [{ role: 'manager' }], rowCount: 1 };
      if (sql.includes('SELECT b.id AS business_id,p.id,p.name')) {
        return { rows: [{
          business_id: businessId, id: productId, name: { en: 'Macchiato', am: 'ማኪያቶ', om: 'Makiyatoo' },
          price_etb: '80.00', promotional_price_etb: '65.00',
        }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO orders')) {
        state.trackingHash = params[7];
        state.order = {
          id: orderId, order_number: '45', status: 'pending',
          created_at: '2026-12-16T10:00:00.000Z', total_etb: '130.00',
          customer_name: params[1], customer_phone: params[2], order_type: params[3],
        };
        return { rows: [state.order], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO order_items')) {
        state.insertedItems.push(params);
        return { rows: [], rowCount: 1 };
      }
      if (sql.includes('FROM orders WHERE id=$1 AND tracking_token_hash=$2')) {
        return params[1] === state.trackingHash && state.order
          ? { rows: [state.order], rowCount: 1 }
          : { rows: [], rowCount: 0 };
      }
      if (sql.includes('FROM order_items WHERE order_id=$1')) {
        return { rows: state.insertedItems.map(item => ({
          product_name: JSON.parse(item[3]), unit_price_etb: item[4], quantity: item[5],
          line_total_etb: item[6], item_notes: item[7],
        })), rowCount: state.insertedItems.length };
      }
      if (sql.includes('SELECT o.id,o.order_number')) return { rows: [], rowCount: 0 };
      if (sql.includes('SELECT id,status FROM orders')) return { rows: [{ id: orderId, status: 'pending' }], rowCount: 1 };
      if (sql.includes('UPDATE orders SET status=')) return { rows: [{ id: orderId, status: params[2], updated_at: '2026-12-16T10:05:00.000Z' }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
  };
  return pool;
}

describe('AMAL customer ordering', () => {
  it('creates a guest order using server prices and returns a private tracking token', async () => {
    const pool = makePool();
    const response = await request(createApp(pool as any))
      .post('/api/public/menus/jimma-cafe/orders')
      .send({
        customerName: 'Test Customer',
        customerPhone: '+251911000000',
        orderType: 'pickup',
        items: [{ productId, quantity: 2 }],
      });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: orderId,
      orderNumber: 'AMAL-000045',
      status: 'pending',
      totalETB: 130,
    });
    expect(response.body.trackingToken).toHaveLength(64);
    expect(pool.state.insertedItems).toHaveLength(1);
    expect(pool.state.insertedItems[0][4]).toBe(65);
    expect(pool.state.insertedItems[0][5]).toBe(2);
  });

  it('rejects a dine-in order without a table number', async () => {
    const response = await request(createApp(makePool() as any))
      .post('/api/public/menus/jimma-cafe/orders')
      .send({
        customerName: 'Test Customer',
        customerPhone: '+251911000000',
        orderType: 'dine_in',
        items: [{ productId, quantity: 1 }],
      });
    expect(response.status).toBe(400);
  });

  it('allows only the holder of the tracking token to read a guest order', async () => {
    const pool = makePool();
    const app = createApp(pool as any);
    const created = await request(app)
      .post('/api/public/menus/jimma-cafe/orders')
      .send({
        customerName: 'Test Customer',
        customerPhone: '+251911000000',
        orderType: 'pickup',
        items: [{ productId, quantity: 1 }],
      });
    const wrongToken = await request(app)
      .post(`/api/public/orders/${orderId}/track`)
      .send({ trackingToken: '0'.repeat(64) });
    expect(wrongToken.status).toBe(404);

    const tracked = await request(app)
      .post(`/api/public/orders/${orderId}/track`)
      .send({ trackingToken: created.body.trackingToken });
    expect(tracked.status).toBe(200);
    expect(tracked.body.orderNumber).toBe('AMAL-000045');
  });

  it('requires business membership to access the order inbox', async () => {
    const response = await request(createApp(makePool() as any))
      .get(`/api/businesses/${businessId}/orders`);
    expect(response.status).toBe(401);
  });

  it('allows an authenticated business manager to advance an order', async () => {
    const response = await request(createApp(makePool() as any))
      .patch(`/api/businesses/${businessId}/orders/${orderId}/status`)
      .set('Cookie', 'amal_session=operator-token')
      .send({ status: 'accepted' });
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('accepted');
  });
});

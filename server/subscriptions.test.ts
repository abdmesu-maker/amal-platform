import { describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from './app';

const businessId = '00000000-0000-4000-8000-000000000001';
const paymentId = '00000000-0000-4000-8000-000000000099';
const ownerId = '00000000-0000-4000-8000-000000000010';
const adminId = '00000000-0000-4000-8000-000000000011';
const ownerHash = crypto.createHash('sha256').update('owner-token').digest('hex');
const adminHash = crypto.createHash('sha256').update('admin-token').digest('hex');

function makePool(user: 'owner' | 'admin' = 'owner') {
  const calls: Array<{ sql: string; params: any[] }> = [];
  return {
    calls,
    async query(sql: string, params: any[] = []) {
      calls.push({ sql, params });
      if (sql.includes('FROM sessions s JOIN users u')) {
        const isAdmin = params[0] === adminHash;
        const isOwner = params[0] === ownerHash;
        return {
          rows: isAdmin ? [{ id: adminId, email: 'admin@example.com', name: 'Admin', role: 'super_admin', status: 'active' }]
            : isOwner ? [{ id: ownerId, email: 'owner@example.com', name: 'Owner', role: 'business_owner', status: 'active' }] : [],
          rowCount: isAdmin || isOwner ? 1 : 0,
        };
      }
      if (sql.includes('SELECT set_config')) return { rows: [], rowCount: 1 };
      if (sql.includes('FROM business_memberships')) return { rows: [{ role: 'owner' }], rowCount: 1 };
      if (sql.includes('SELECT b.status,s.tier')) return { rows: [{ status: 'active', tier: 'STANDARD', subscription_status: 'active' }], rowCount: 1 };
      if (sql.includes('SELECT 1 FROM subscription_payments WHERE business_id')) return { rows: [], rowCount: 0 };
      if (sql.includes('INSERT INTO subscription_payments')) return { rows: [{
        id: paymentId, requested_tier: 'PREMIUM', period_months: 1, amount_etb: '250',
        provider: 'TELEBIRR', reference: 'TX-12345', status: 'pending',
      }], rowCount: 1 };
      if (sql.includes('SELECT id,business_id,requested_tier,period_months,amount_etb,provider,reference,status')) return { rows: [{
        id: paymentId, business_id: businessId, requested_tier: 'PREMIUM', period_months: 1,
        amount_etb: '250', provider: 'TELEBIRR', reference: 'TX-12345', status: 'pending',
      }], rowCount: 1 };
      if (sql.includes('SELECT id FROM subscription_payments')) return { rows: [], rowCount: 0 };
      if (sql.includes('SELECT status FROM businesses')) return { rows: [{ status: 'active' }], rowCount: 1 };
      if (sql.includes('UPDATE subscription_payments')) return { rows: [{
        id: paymentId, business_id: businessId, requested_tier: 'PREMIUM',
        amount_etb: '250', provider: 'TELEBIRR', reference: 'TX-12345',
        status: params[1], reviewed_at: '2026-12-16T00:00:00Z', admin_note: params[3],
      }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    },
  };
}

describe('AMAL manual subscription verification', () => {
  it('submits a paid-plan request without activating the subscription', async () => {
    const pool = makePool();
    const response = await request(createApp(pool as any))
      .post(`/api/businesses/${businessId}/subscription-payments`)
      .set('Cookie', 'amal_session=owner-token')
      .send({
        requestedTier: 'PREMIUM', amountETB: 250, provider: 'TELEBIRR',
        reference: 'TX-12345', screenshotUrl: 'https://evidence.example/receipt.png', periodMonths: 1,
      });

    expect(response.status).toBe(201);
    expect(response.body.payment.status).toBe('pending');
    expect(response.body.message).toContain('has not been upgraded');
    expect(pool.calls.some(call => call.sql.includes('UPDATE subscriptions'))).toBe(false);
  });

  it('accepts Standard as a paid subscription and leaves it pending until verification', async () => {
    const pool = makePool();
    const response = await request(createApp(pool as any))
      .post(`/api/businesses/${businessId}/subscription-payments`)
      .set('Cookie', 'amal_session=owner-token')
      .send({
        requestedTier: 'STANDARD', amountETB: 100, provider: 'CBE_BIRR',
        reference: 'STD-12345', periodMonths: 1,
      });

    expect(response.status).toBe(201);
    expect(response.body.payment.status).toBe('pending');
    expect(pool.calls.some(call => call.sql.includes('INSERT INTO subscription_payments') && call.params.includes('STANDARD'))).toBe(true);
    expect(pool.calls.some(call => call.sql.includes('UPDATE subscriptions'))).toBe(false);
  });

  it('requires an independent verification note before approval', async () => {
    const response = await request(createApp(makePool('admin') as any))
      .patch(`/api/admin/subscription-payments/${paymentId}/review`)
      .set('Cookie', 'amal_session=admin-token')
      .send({ decision: 'verify', verificationNote: 'Receipt screenshot looks valid' });
    expect(response.status).toBe(400);
  });

  it('activates the paid tier only through the administrator verification route', async () => {
    const pool = makePool('admin');
    const response = await request(createApp(pool as any))
      .patch(`/api/admin/subscription-payments/${paymentId}/review`)
      .set('Cookie', 'amal_session=admin-token')
      .send({ decision: 'verify', verificationNote: 'Confirmed against provider statement TX-12345', independentlyVerified: true });

    expect(response.status).toBe(200);
    expect(response.body.subscriptionActivated).toBe(true);
    expect(pool.calls.some(call => call.sql.includes('UPDATE subscriptions'))).toBe(true);
    expect(pool.calls.some(call => call.params.includes('SUBSCRIPTION_PAYMENT_VERIFIED'))).toBe(true);
  });

  it('does not activate a subscription when a request is rejected', async () => {
    const pool = makePool('admin');
    const response = await request(createApp(pool as any))
      .patch(`/api/admin/subscription-payments/${paymentId}/review`)
      .set('Cookie', 'amal_session=admin-token')
      .send({ decision: 'reject', verificationNote: 'Provider reference not found in account statement' });

    expect(response.status).toBe(200);
    expect(response.body.subscriptionActivated).toBe(false);
    expect(pool.calls.some(call => call.sql.includes('UPDATE subscriptions'))).toBe(false);
  });
});

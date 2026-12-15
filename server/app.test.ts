import { describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from './app';

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createTestPool(options: { user?: any; membership?: boolean } = {}) {
  const pool = {
    async query(sql: string, params: any[] = []) {
      if (sql.includes('FROM sessions s JOIN users u')) {
        const token = params[0];
        if (token === hashToken('owner-token') && options.user) {
          return { rows: [options.user], rowCount: 1 };
        }
        if (token === hashToken('admin-token') && options.user) {
          return { rows: [options.user], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }
      if (sql.includes('FROM business_memberships')) {
        return { rows: options.membership ? [{ '?column?': 1 }] : [], rowCount: options.membership ? 1 : 0 };
      }
      if (sql.includes('WHERE slug=$1') && sql.includes('FROM businesses')) {
        return { rows: [], rowCount: 0 };
      }
      if (sql.includes('SELECT 1 FROM businesses WHERE slug=$1')) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [], rowCount: 0 };
    },
  };
  return pool as any;
}

describe('AMAL server security', () => {
  it('reports health', async () => {
    const app = createApp(createTestPool());
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });

  it('rejects unauthenticated protected business access', async () => {
    const app = createApp(createTestPool());
    const response = await request(app).get('/api/businesses/00000000-0000-4000-8000-000000000001');
    expect(response.status).toBe(401);
  });

  it('rejects unknown public slugs without demo fallback', async () => {
    const app = createApp(createTestPool());
    const response = await request(app).get('/api/public/menus/not-a-real-business');
    expect(response.status).toBe(404);
  });

  it('rejects normal owners from administrator APIs', async () => {
    const app = createApp(createTestPool({
      user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .get('/api/admin/businesses')
      .set('Cookie', 'amal_session=owner-token');
    expect(response.status).toBe(403);
  });

  it('rejects a user who is not a member of the requested business', async () => {
    const app = createApp(createTestPool({
      membership: false,
      user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .get('/api/businesses/00000000-0000-4000-8000-000000000001/categories')
      .set('Cookie', 'amal_session=owner-token');
    expect(response.status).toBe(403);
  });

  it('allows a verified member of the requested business', async () => {
    const pool = createTestPool({
      membership: true,
      user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'business_owner', status: 'active' },
    });
    const app = createApp(pool);
    const response = await request(app)
      .get('/api/businesses/00000000-0000-4000-8000-000000000001/categories')
      .set('Cookie', 'amal_session=owner-token');
    expect(response.status).toBe(200);
  });
});

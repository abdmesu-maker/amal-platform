import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from './app';

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createTestPool(options: { user?: any; resetUserId?: string; membership?: boolean; membershipRole?: 'owner' | 'manager' | 'staff'; categoryBelongs?: boolean; categoryHasProducts?: boolean; categoryExists?: boolean; productExists?: boolean } = {}) {
  const loginLimits = new Map<string, { attempts: number; maximum: number; locked: boolean }>();
  const pool = {
    async query(sql: string, params: any[] = []) {
      if (sql.includes('FROM login_attempt_limits')) {
        const identifiers = params[0] as string[];
        const blocked = identifiers.some(identifier => loginLimits.get(identifier)?.locked);
        return { rows: blocked ? [{ identifier_hash: 'locked' }] : [], rowCount: blocked ? 1 : 0 };
      }
      if (sql.includes('INSERT INTO login_attempt_limits')) {
        const identifier = params[0] as string;
        const maximum = params[1] as number;
        const previous = loginLimits.get(identifier);
        const attempts = (previous?.attempts || 0) + 1;
        loginLimits.set(identifier, { attempts, maximum, locked: attempts >= maximum });
        return { rows: [], rowCount: 1 };
      }
      if (sql.includes('DELETE FROM login_attempt_limits')) {
        const identifiers = Array.isArray(params[0]) ? params[0] as string[] : [params[0] as string];
        identifiers.forEach(identifier => loginLimits.delete(identifier));
        return { rows: [], rowCount: identifiers.length };
      }
      if (sql.includes('SELECT id FROM users WHERE lower(email)=lower($1)')) {
        return { rows: options.resetUserId ? [{ id: options.resetUserId }] : [], rowCount: options.resetUserId ? 1 : 0 };
      }
      if (sql.includes('FROM users WHERE lower(email)=lower($1)')) {
        return { rows: [], rowCount: 0 };
      }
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
      if (sql.includes('DELETE FROM menu_categories c')) {
        const deleted = options.categoryExists !== false && !options.categoryHasProducts;
        return { rows: deleted ? [{ id: params[1] }] : [], rowCount: deleted ? 1 : 0 };
      }
      if (sql.includes('SELECT 1 FROM menu_categories WHERE business_id=$1 AND id=$2')) {
        return { rows: options.categoryExists === false ? [] : [{ '?column?': 1 }], rowCount: options.categoryExists === false ? 0 : 1 };
      }
      if (sql.includes('SELECT 1 FROM menu_products WHERE business_id=$1 AND category_id=$2')) {
        return { rows: options.categoryHasProducts ? [{ '?column?': 1 }] : [], rowCount: options.categoryHasProducts ? 1 : 0 };
      }
      if (sql.includes('DELETE FROM menu_products WHERE business_id=$1 AND id=$2')) {
        return { rows: options.productExists === false ? [] : [{ id: params[1] }], rowCount: options.productExists === false ? 0 : 1 };
      }
      if (sql.includes('SELECT 1 FROM menu_categories WHERE id=$1 AND business_id=$2')) {
        return { rows: options.categoryBelongs === false ? [] : [{ '?column?': 1 }], rowCount: options.categoryBelongs === false ? 0 : 1 };
      }
      if (sql.includes('UPDATE businesses SET name=COALESCE')) {
        return { rows: [{ id: params[0], name: params[1] }], rowCount: 1 };
      }
      if (sql.includes('UPDATE menu_categories SET')) {
        return { rows: [{ id: params[1], business_id: params[0], name: params[2] }], rowCount: 1 };
      }
      if (sql.includes('UPDATE menu_products SET')) {
        return { rows: [{ id: params[1], business_id: params[0], category_id: params[2] }], rowCount: 1 };
      }
      if (sql.includes('FROM business_memberships')) {
        return { rows: options.membership ? [{ role: options.membershipRole || 'owner' }] : [], rowCount: options.membership ? 1 : 0 };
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

  it('throttles an email and source-IP pair after ten failed login attempts', async () => {
    const app = createApp(createTestPool());
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'unknown@example.com', password: 'incorrect-password' });
      expect(response.status).toBe(401);
    }

    const lockedResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: 'unknown@example.com', password: 'incorrect-password' });
    expect(lockedResponse.status).toBe(429);
    expect(lockedResponse.headers['retry-after']).toBe('900');
  });

  it('throttles a source IP after fifty failed attempts across different emails', async () => {
    const app = createApp(createTestPool());
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: `unknown${attempt}@example.com`, password: 'incorrect-password' });
      expect(response.status).toBe(401);
    }

    const lockedResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: 'another-user@example.com', password: 'incorrect-password' });
    expect(lockedResponse.status).toBe(429);
    expect(lockedResponse.headers['retry-after']).toBe('900');
  });

  it('throttles password reset requests after five attempts for the same email and source IP', async () => {
    const app = createApp(createTestPool());
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app)
        .post('/api/auth/password-reset/request')
        .send({ email: 'unknown@example.com' });
      expect(response.status).toBe(200);
    }

    const lockedResponse = await request(app)
      .post('/api/auth/password-reset/request')
      .send({ email: 'unknown@example.com' });
    expect(lockedResponse.status).toBe(429);
    expect(lockedResponse.headers['retry-after']).toBe('900');
  });

  it('sends a password reset email without exposing whether the account exists', async () => {
    vi.stubEnv('RESET_EMAIL_API_KEY', 'test-api-key');
    vi.stubEnv('RESET_EMAIL_FROM', 'AMAL <security@example.com>');
    vi.stubEnv('APP_URL', 'https://amal.et');
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    try {
      const app = createApp(createTestPool({ resetUserId: '00000000-0000-4000-8000-000000000099' }));
      const response = await request(app)
        .post('/api/auth/password-reset/request')
        .send({ email: 'OWNER@EXAMPLE.COM' });
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('If the account exists, reset instructions will be sent.');
      expect(fetchMock).toHaveBeenCalledOnce();
      const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('https://api.resend.com/emails');
      expect(options.headers).toMatchObject({ Authorization: 'Bearer test-api-key' });
      expect(String(options.body)).toContain('owner@example.com');
      expect(String(options.body)).toContain('https://amal.et/reset-password?token=');
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });

  it('does not send or create a reset link when email delivery is not configured', async () => {
    vi.stubEnv('RESET_EMAIL_API_KEY', '');
    vi.stubEnv('RESET_EMAIL_FROM', '');
    vi.stubEnv('APP_URL', 'https://amal.et');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    try {
      const app = createApp(createTestPool({ resetUserId: '00000000-0000-4000-8000-000000000099' }));
      const response = await request(app)
        .post('/api/auth/password-reset/request')
        .send({ email: 'owner@example.com' });
      expect(response.status).toBe(200);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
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

  it('returns stable business IDs and creation dates in the public directory', async () => {
    const id = '00000000-0000-4000-8000-000000000031';
    const createdAt = '2026-12-15T10:00:00.000Z';
    let publicDirectoryQuery = '';
    const pool = {
      async query(sql: string) {
        if (sql.includes('FROM businesses b') && sql.includes('JOIN subscriptions')) {
          publicDirectoryQuery = sql;
          return {
            rows: [{
              id,
              slug: 'jimma-cafe',
              name: 'Jimma Cafe',
              category: 'Cafe',
              created_at: createdAt,
            }],
            rowCount: 1,
          };
        }
        return { rows: [], rowCount: 0 };
      },
    };

    const response = await request(createApp(pool as any)).get('/api/public/businesses');

    expect(response.status).toBe(200);
    expect(response.body[0]).toMatchObject({ id, slug: 'jimma-cafe', created_at: createdAt });
    expect(publicDirectoryQuery).toContain('SELECT b.id,b.slug');
    expect(publicDirectoryQuery).toContain('b.theme,b.created_at');
  });

  it('returns stable tenant-scoped category and product IDs for a public QR menu', async () => {
    const categoryId = '00000000-0000-4000-8000-000000000010';
    const productId = '00000000-0000-4000-8000-000000000020';
    const queries: string[] = [];
    const pool = {
      async query(sql: string) {
        queries.push(sql);
        if (sql.includes('FROM businesses b') && sql.includes('WHERE b.slug=$1')) {
          return { rows: [{
            id: '00000000-0000-4000-8000-000000000001',
            slug: 'jimma-cafe',
            name: 'Jimma Cafe',
            category: 'Cafe',
            status: 'active',
          }], rowCount: 1 };
        }
        if (sql.includes('FROM menu_categories c')) {
          return { rows: [{
            id: categoryId,
            name: { en: 'Drinks' },
            description: {},
            display_order: 0,
            is_active: true,
            products: [{
              id: productId,
              category_id: categoryId,
              name: { en: 'Coffee' },
              description: { en: 'Fresh coffee' },
              price_etb: 45,
              promotional_price_etb: null,
              image_url: null,
              video_url: null,
              is_available: true,
              is_recommended: false,
              is_popular: false,
              tags: [],
              ingredients: {},
              allergens: [],
            }],
          }], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      },
    };
    const response = await request(createApp(pool as any)).get('/api/public/menus/jimma-cafe');

    expect(response.status).toBe(200);
    expect(response.body.categories[0].id).toBe(categoryId);
    expect(response.body.categories[0].products[0].id).toBe(productId);
    expect(response.body.categories[0].products[0].categoryId).toBe(categoryId);
    expect(queries.find(query => query.includes('menu_products p'))).toContain('p.business_id=c.business_id');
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


  it('prevents staff members from creating menu categories', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'staff',
      user: { id: 'u1', email: 'staff@example.com', name: 'Staff', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .post('/api/businesses/00000000-0000-4000-8000-000000000001/categories')
      .set('Cookie', 'amal_session=owner-token')
      .send({ name: { en: 'Drinks' }, description: {}, displayOrder: 0 });
    expect(response.status).toBe(403);
    expect(response.body.error).toContain('role');
  });

  it('prevents staff members from updating menu categories', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'staff',
      user: { id: 'u1', email: 'staff@example.com', name: 'Staff', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .patch('/api/businesses/00000000-0000-4000-8000-000000000001/categories/00000000-0000-4000-8000-000000000002')
      .set('Cookie', 'amal_session=owner-token')
      .send({ name: { en: 'Updated drinks' } });
    expect(response.status).toBe(403);
  });

  it('prevents staff members from deleting menu products', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'staff',
      user: { id: 'u1', email: 'staff@example.com', name: 'Staff', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .delete('/api/businesses/00000000-0000-4000-8000-000000000001/products/00000000-0000-4000-8000-000000000002')
      .set('Cookie', 'amal_session=owner-token');
    expect(response.status).toBe(403);
  });

  it('allows managers to update a category within their business', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'manager',
      user: { id: 'u1', email: 'manager@example.com', name: 'Manager', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .patch('/api/businesses/00000000-0000-4000-8000-000000000001/categories/00000000-0000-4000-8000-000000000002')
      .set('Cookie', 'amal_session=owner-token')
      .send({ name: { en: 'Updated drinks' }, isActive: true });
    expect(response.status).toBe(200);
    expect(response.body.id).toBe('00000000-0000-4000-8000-000000000002');
  });

  it('rejects moving a product into another business’s category', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'manager',
      categoryBelongs: false,
      user: { id: 'u1', email: 'manager@example.com', name: 'Manager', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .patch('/api/businesses/00000000-0000-4000-8000-000000000001/products/00000000-0000-4000-8000-000000000002')
      .set('Cookie', 'amal_session=owner-token')
      .send({
        categoryId: '00000000-0000-4000-8000-000000000003',
        name: { en: 'Coffee' }, description: { en: '' }, priceETB: 100,
        promotionalPriceETB: null, imageUrl: null, videoUrl: null,
        isAvailable: true, isRecommended: false, isPopular: false,
        tags: [], ingredients: { en: [], am: [], om: [] }, allergens: [], displayOrder: 0,
      });
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('does not belong');
  });

  it('allows managers to update a product in their business', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'manager',
      user: { id: 'u1', email: 'manager@example.com', name: 'Manager', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .patch('/api/businesses/00000000-0000-4000-8000-000000000001/products/00000000-0000-4000-8000-000000000002')
      .set('Cookie', 'amal_session=owner-token')
      .send({
        categoryId: '00000000-0000-4000-8000-000000000003',
        name: { en: 'Coffee' }, description: { en: '' }, priceETB: 100,
        promotionalPriceETB: null, imageUrl: null, videoUrl: null,
        isAvailable: true, isRecommended: false, isPopular: false,
        tags: [], ingredients: { en: [], am: [], om: [] }, allergens: [], displayOrder: 0,
      });
    expect(response.status).toBe(200);
    expect(response.body.id).toBe('00000000-0000-4000-8000-000000000002');
  });

  it('prevents deleting a category that still contains products', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'manager',
      categoryExists: true,
      categoryHasProducts: true,
      user: { id: 'u1', email: 'manager@example.com', name: 'Manager', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .delete('/api/businesses/00000000-0000-4000-8000-000000000001/categories/00000000-0000-4000-8000-000000000002')
      .set('Cookie', 'amal_session=owner-token');
    expect(response.status).toBe(409);
  });

  it('allows managers to delete a product in their business', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'manager',
      productExists: true,
      user: { id: 'u1', email: 'manager@example.com', name: 'Manager', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .delete('/api/businesses/00000000-0000-4000-8000-000000000001/products/00000000-0000-4000-8000-000000000002')
      .set('Cookie', 'amal_session=owner-token');
    expect(response.status).toBe(204);
  });

  it('allows owners to update their business profile', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'owner',
      user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .patch('/api/businesses/00000000-0000-4000-8000-000000000001/profile')
      .set('Cookie', 'amal_session=owner-token')
      .send({ name: 'Updated Restaurant', phone: '+251900000000' });
    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Updated Restaurant');
  });

  it('denies managers from changing owner-only business profile settings', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'manager',
      user: { id: 'u1', email: 'manager@example.com', name: 'Manager', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .patch('/api/businesses/00000000-0000-4000-8000-000000000001/profile')
      .set('Cookie', 'amal_session=owner-token')
      .send({ name: 'Unauthorized Rename' });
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
  it('rejects a promotional price above the regular price when creating a product', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'owner',
      user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .post('/api/businesses/00000000-0000-4000-8000-000000000001/products')
      .set('Cookie', 'amal_session=owner-token')
      .send({
        categoryId: '00000000-0000-4000-8000-000000000002',
        name: { en: 'Coffee' },
        description: { en: 'Fresh coffee' },
        priceETB: 50,
        promotionalPriceETB: 60,
      });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid product data');
  });

  it('rejects a promotional price above the regular price when updating a product', async () => {
    const app = createApp(createTestPool({
      membership: true,
      membershipRole: 'owner',
      user: { id: 'u1', email: 'owner@example.com', name: 'Owner', role: 'business_owner', status: 'active' },
    }));
    const response = await request(app)
      .patch('/api/businesses/00000000-0000-4000-8000-000000000001/products/00000000-0000-4000-8000-000000000003')
      .set('Cookie', 'amal_session=owner-token')
      .send({
        categoryId: '00000000-0000-4000-8000-000000000002',
        name: { en: 'Coffee' },
        description: { en: 'Fresh coffee' },
        priceETB: 50,
        promotionalPriceETB: 60,
        imageUrl: null,
        videoUrl: null,
        isAvailable: true,
        isRecommended: false,
        isPopular: false,
        tags: [],
        ingredients: { en: [], am: [], om: [] },
        allergens: [],
        displayOrder: 0,
      });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid product update');
  });

});

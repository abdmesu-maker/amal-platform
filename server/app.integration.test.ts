import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type pg from 'pg';
import { createApp } from './app';
import { createPool } from './db';

const integrationEnabled = Boolean(process.env.DATABASE_URL);

describe.skipIf(!integrationEnabled)('AMAL PostgreSQL integration', () => {
  let pool: pg.Pool;
  let setupPool: pg.Pool;
  let app: ReturnType<typeof createApp>;
  let businessA: string;
  let businessB: string;
  let businessPendingId: string;
  let ownerId: string;
  let managerId: string;
  let staffId: string;
  let adminId: string;
  let inviteeId: string;
  let categoryA: string;
  let categoryB: string;
  let productA: string;

  const ownerToken = 'integration-owner-session-token';
  const managerToken = 'integration-manager-session-token';
  const staffToken = 'integration-staff-session-token';
  const adminToken = 'integration-admin-session-token';
  const hash = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

  beforeAll(async () => {
    pool = createPool();
    setupPool = createPool(process.env.TEST_ADMIN_DATABASE_URL || process.env.DATABASE_URL);
    app = createApp(pool);

    const suffix = crypto.randomUUID().slice(0, 8);
    const passwordHash = await bcrypt.hash('Integration-Test-Password-2026!', 4);

    const owner = await setupPool.query(
      "INSERT INTO users(email,password_hash,name,role,status) VALUES($1,$2,'Integration Owner','business_owner','active') RETURNING id",
      [`owner-${suffix}@integration.amal.test`, passwordHash],
    );
    const manager = await setupPool.query(
      "INSERT INTO users(email,password_hash,name,role,status) VALUES($1,$2,'Integration Manager','business_owner','active') RETURNING id",
      [`manager-${suffix}@integration.amal.test`, passwordHash],
    );
    const staff = await setupPool.query(
      "INSERT INTO users(email,password_hash,name,role,status) VALUES($1,$2,'Integration Staff','business_owner','active') RETURNING id",
      [`staff-${suffix}@integration.amal.test`, passwordHash],
    );
    const admin = await setupPool.query(
      "INSERT INTO users(email,password_hash,name,role,status) VALUES($1,$2,'Integration Admin','super_admin','active') RETURNING id",
      [`admin-${suffix}@integration.amal.test`, passwordHash],
    );
    ownerId = owner.rows[0].id;
    managerId = manager.rows[0].id;
    staffId = staff.rows[0].id;
    adminId = admin.rows[0].id;
    const invitee = await setupPool.query(
      "INSERT INTO users(email,password_hash,name,role,status) VALUES($1,$2,'Integration Invitee','business_owner','active') RETURNING id",
      [`invitee-${suffix}@integration.amal.test`, passwordHash],
    );
    inviteeId = invitee.rows[0].id;

    const a = await setupPool.query(
      "INSERT INTO businesses(slug,name,category,status,email) VALUES($1,'Integration Cafe A','cafe','active','private-a@amal.test') RETURNING id",
      [`integration-cafe-a-${suffix}`],
    );
    const b = await setupPool.query(
      "INSERT INTO businesses(slug,name,category,status,email) VALUES($1,'Integration Cafe B','cafe','suspended','private-b@amal.test') RETURNING id",
      [`integration-cafe-b-${suffix}`],
    );
    businessA = a.rows[0].id;
    businessB = b.rows[0].id;
    await setupPool.query(
      "INSERT INTO subscriptions(business_id,tier,status,expires_at) VALUES($1,'STANDARD','active',now()+interval '30 days')",
      [businessA],
    );
    const pendingBusiness = await setupPool.query(
      "INSERT INTO businesses(slug,name,category,status) VALUES($1,'Integration Pending Cafe','cafe','pending') RETURNING id",
      [`integration-pending-cafe-${suffix}`],
    );
    businessPendingId = pendingBusiness.rows[0].id;
    await setupPool.query(
      "INSERT INTO subscriptions(business_id,tier,status) VALUES($1,'STANDARD','pending')",
      [businessPendingId],
    );

    await setupPool.query(
      "INSERT INTO business_memberships(business_id,user_id,role) VALUES($1,$2,'owner'),($1,$3,'manager'),($1,$4,'staff')",
      [businessA, ownerId, managerId, staffId],
    );

    const catA = await setupPool.query(
      "INSERT INTO menu_categories(business_id,name) VALUES($1,$2::jsonb) RETURNING id",
      [businessA, JSON.stringify({ en: 'Drinks' })],
    );
    const catB = await setupPool.query(
      "INSERT INTO menu_categories(business_id,name) VALUES($1,$2::jsonb) RETURNING id",
      [businessB, JSON.stringify({ en: 'Private menu category' })],
    );
    categoryA = catA.rows[0].id;
    categoryB = catB.rows[0].id;

    const product = await setupPool.query(
      "INSERT INTO menu_products(business_id,category_id,name,price_etb) VALUES($1,$2,$3::jsonb,45) RETURNING id",
      [businessA, categoryA, JSON.stringify({ en: 'Test Coffee' })],
    );
    productA = product.rows[0].id;

    const sessionExpires = new Date(Date.now() + 60 * 60 * 1000);
    await setupPool.query(
      'INSERT INTO sessions(id_hash,user_id,expires_at) VALUES($1,$2,$6),($3,$4,$6),($5,$7,$6),($8,$9,$6)',
      [hash(ownerToken), ownerId, hash(managerToken), managerId, hash(staffToken), sessionExpires, staffId, hash(adminToken), adminId],
    );
  }, 30000);

  afterAll(async () => {
    if (!pool) return;
    await setupPool.query(
      'DELETE FROM audit_logs WHERE business_id=ANY($1::uuid[]) OR actor_user_id=ANY($2::uuid[])',
      [[businessA, businessB, businessPendingId].filter(Boolean), [ownerId, managerId, staffId, adminId, inviteeId].filter(Boolean)],
    );
    if (businessA || businessB) {
      await setupPool.query('DELETE FROM businesses WHERE id=ANY($1::uuid[])', [[businessA, businessB, businessPendingId].filter(Boolean)]);
    }
    if (ownerId || managerId || staffId || adminId) {
      await setupPool.query('DELETE FROM users WHERE id=ANY($1::uuid[])', [[ownerId, managerId, staffId, adminId].filter(Boolean)]);
    }
    await setupPool.end();
    await pool.end();
  });

  it('serves only the active business public menu and omits private account fields', async () => {
    const business = await setupPool.query('SELECT slug FROM businesses WHERE id=$1', [businessA]);
    const response = await request(app).get(`/api/public/menus/${business.rows[0].slug}?source=qr`);
    const directView = await request(app).get(`/api/public/menus/${business.rows[0].slug}`);

    expect(response.status).toBe(200);
    expect(directView.status).toBe(200);
    let engagement = await setupPool.query(
      "SELECT event_type,COUNT(*)::int AS total FROM menu_analytics_events WHERE business_id=$1 GROUP BY event_type",
      [businessA],
    );
    // The HTTP middleware commits request transactions on response finish.
    for (let attempt = 0; attempt < 20 && engagement.rows.reduce((sum, row) => sum + row.total, 0) < 2; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 10));
      engagement = await setupPool.query(
        "SELECT event_type,COUNT(*)::int AS total FROM menu_analytics_events WHERE business_id=$1 GROUP BY event_type",
        [businessA],
      );
    }
    expect(engagement.rows).toEqual(expect.arrayContaining([
      expect.objectContaining({ event_type: 'qr_scan', total: 1 }),
      expect.objectContaining({ event_type: 'menu_view', total: 1 }),
    ]));
    const report = await request(app)
      .get(`/api/businesses/${businessA}/reports?days=7`)
      .set('Cookie', `amal_session=${managerToken}`);
    expect(report.status).toBe(200);
    expect(report.body.summary).toMatchObject({ menuViews: 1, qrScans: 1 });
    expect(response.body.categories.map((category: any) => category.id)).toContain(categoryA);
    expect(response.body.categories.flatMap((category: any) => category.products).map((product: any) => product.id)).toContain(productA);
    expect(response.body.categories.map((category: any) => category.id)).not.toContain(categoryB);
    expect(response.body.business.email).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toContain('private-a@amal.test');
    const publicEntitlements = await pool.query(
      "SELECT business_id FROM subscriptions WHERE status='active' AND expires_at>now()",
    );
    expect(publicEntitlements.rows.map(row => row.business_id)).toContain(businessA);
    expect(publicEntitlements.rows.map(row => row.business_id)).not.toContain(businessPendingId);
  });

  it('denies a member of one tenant from reading another tenant', async () => {
    const response = await request(app)
      .get(`/api/businesses/${businessB}/categories`)
      .set('Cookie', `amal_session=${ownerToken}`);
    expect(response.status).toBe(403);
  });

  it('allows a manager to create a category inside their own tenant', async () => {
    const response = await request(app)
      .post(`/api/businesses/${businessA}/categories`)
      .set('Cookie', `amal_session=${managerToken}`)
      .send({ name: { en: 'Hot Drinks', am: 'ሙቅ መጠጦች', om: 'Dhugaatii ho’aa' } });
    expect(response.status).toBe(201);
    expect(response.body.business_id).toBe(businessA);
  });

  it('rejects staff menu mutations against the real database', async () => {
    const response = await request(app)
      .post(`/api/businesses/${businessA}/categories`)
      .set('Cookie', `amal_session=${staffToken}`)
      .send({ name: { en: 'Unauthorized' } });
    expect(response.status).toBe(403);
  });

  it('rejects a product assigned to another tenant category', async () => {
    const response = await request(app)
      .post(`/api/businesses/${businessA}/products`)
      .set('Cookie', `amal_session=${managerToken}`)
      .send({ categoryId: categoryB, name: { en: 'Invalid product' }, priceETB: 20 });
    expect(response.status).toBe(400);
  });

  it('applies PostgreSQL RLS to unscoped tenant reads for a signed-in owner', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        "SELECT set_config('amal.user_id',$1,true), set_config('amal.is_super_admin','false',true)",
        [ownerId],
      );
      const visible = await client.query('SELECT id FROM businesses');
      expect(visible.rows.map(row => row.id)).toContain(businessA);
      expect(visible.rows.map(row => row.id)).not.toContain(businessB);
      const foreignCategories = await client.query('SELECT id FROM menu_categories WHERE business_id=$1', [businessB]);
      expect(foreignCategories.rowCount).toBe(0);
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });

  it('prevents a tenant owner from granting themselves membership in another business', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        "SELECT set_config('amal.user_id',$1,true), set_config('amal.is_super_admin','false',true)",
        [ownerId],
      );
      await expect(
        client.query(
          "INSERT INTO business_memberships(business_id,user_id,role) VALUES($1,$2,'owner')",
          [businessB, ownerId],
        ),
      ).rejects.toMatchObject({ code: '42501' });
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });

  it('allows owners to invite staff but blocks cross-tenant grants and ownership escalation', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        "SELECT set_config('amal.user_id',$1,true), set_config('amal.is_super_admin','false',true)",
        [ownerId],
      );
      await client.query(
        "INSERT INTO business_memberships(business_id,user_id,role) VALUES($1,$2,'staff')",
        [businessA, inviteeId],
      );

      await client.query('SAVEPOINT ownership_escalation');
      await expect(
        client.query(
          "UPDATE business_memberships SET role='owner' WHERE business_id=$1 AND user_id=$2",
          [businessA, inviteeId],
        ),
      ).rejects.toMatchObject({ code: '42501' });
      await client.query('ROLLBACK TO SAVEPOINT ownership_escalation');

      await client.query('SAVEPOINT cross_tenant_grant');
      await expect(
        client.query(
          "INSERT INTO business_memberships(business_id,user_id,role) VALUES($1,$2,'staff')",
          [businessB, inviteeId],
        ),
      ).rejects.toMatchObject({ code: '42501' });
      await client.query('ROLLBACK TO SAVEPOINT cross_tenant_grant');

      const ownerRemoval = await client.query(
        'DELETE FROM business_memberships WHERE business_id=$1 AND user_id=$2',
        [businessA, ownerId],
      );
      expect(ownerRemoval.rowCount).toBe(0);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  });

  it('authenticates a real PostgreSQL user and creates a persistent session', async () => {
    const email = await setupPool.query('SELECT email FROM users WHERE id=$1', [ownerId]);
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: email.rows[0].email, password: 'Integration-Test-Password-2026!' });
    expect(response.status).toBe(200);
    expect(response.headers['set-cookie']?.[0]).toContain('amal_session=');
    const me = await request(app).get('/api/auth/me').set('Cookie', response.headers['set-cookie'][0].split(';')[0]);
    expect(me.status).toBe(200);
    expect(me.body.id).toBe(ownerId);
  });

  it('keeps Super Admin APIs separate from normal business-owner permissions', async () => {
    const ownerDenied = await request(app)
      .get('/api/admin/businesses')
      .set('Cookie', `amal_session=${ownerToken}`);
    const adminAllowed = await request(app)
      .get('/api/admin/businesses')
      .set('Cookie', `amal_session=${adminToken}`);
    expect(ownerDenied.status).toBe(403);
    expect(adminAllowed.status).toBe(200);
  });

  it('does not activate a paid Standard subscription when Super Admin approves the business', async () => {
    const approved = await request(app)
      .patch(`/api/admin/businesses/${businessPendingId}/status`)
      .set('Cookie', `amal_session=${adminToken}`)
      .send({ status: 'active' });
    expect(approved.status).toBe(200);
    const subscriptionAfterBusinessApproval = await setupPool.query(
      'SELECT status FROM subscriptions WHERE business_id=$1',
      [businessPendingId],
    );
    expect(subscriptionAfterBusinessApproval.rows[0]?.status).toBe('pending');

    const suspended = await request(app)
      .patch(`/api/admin/businesses/${businessPendingId}/status`)
      .set('Cookie', `amal_session=${adminToken}`)
      .send({ status: 'suspended' });
    expect(suspended.status).toBe(200);
    const subscriptionAfterSuspension = await setupPool.query(
      'SELECT status FROM subscriptions WHERE business_id=$1',
      [businessPendingId],
    );
    expect(subscriptionAfterSuspension.rows[0]?.status).toBe('pending');
  });
});

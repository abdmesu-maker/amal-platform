import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import express from 'express';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import { z } from 'zod';
import type pg from 'pg';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; name: string; role: 'super_admin' | 'business_owner' | 'customer'; status: string };
    }
  }
}

const sessionCookie = 'amal_session';

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function hashLoginIdentifier(identifier: string) {
  return crypto.createHash('sha256').update(identifier).digest('hex');
}

function slugify(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 80);
}

function cookieHeader(req: Request) {
  return req.headers.cookie || '';
}

function readCookie(req: Request, name: string) {
  const prefix = `${name}=`;
  const item = cookieHeader(req).split(';').map((value: any) => value.trim()).find((value: any) => value.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : undefined;
}

function serializeCookie(name: string, value: string, options: { maxAge?: number; expires?: Date } = {}) {
  const secure = process.env.NODE_ENV === 'production';
  return [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    secure ? 'Secure' : '',
    options.maxAge ? `Max-Age=${options.maxAge}` : '',
    options.expires ? `Expires=${options.expires.toUTCString()}` : '',
  ].filter(Boolean).join('; ');
}

export function createApp(pool: pg.Pool) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.headers.origin;
      if (origin) {
        const allowed = (process.env.APP_ORIGINS || 'http://localhost:3000,http://localhost:4173').split(',');
        if (!allowed.includes(origin)) return res.status(403).json({ error: 'Invalid origin' });
      }
    }
    next();
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.use(async (req, _res, next) => {
    const token = readCookie(req, sessionCookie);
    if (!token) return next();
    try {
      const result = await pool.query(
        `SELECT u.id,u.email,u.name,u.role,u.status
         FROM sessions s JOIN users u ON u.id=s.user_id
         WHERE s.id_hash=$1 AND s.expires_at>now()`,
        [hashToken(token)],
      );
      if (result.rows[0] && result.rows[0].status === 'active') req.user = result.rows[0];
    } catch {
      // Authentication is fail closed; the protected middleware will reject.
    }
    next();
  });

  function requireAuth(req: Request, res: Response, next: NextFunction) {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    next();
  }

  function requireAdmin(req: Request, res: Response, next: NextFunction) {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (req.user.role !== 'super_admin') return res.status(403).json({ error: 'Administrator access required' });
    next();
  }

  function requireBusinessOwner(allowedMembershipRoles: Array<'owner' | 'manager' | 'staff'> = ['owner', 'manager', 'staff']) {
    return async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) return res.status(401).json({ error: 'Authentication required' });
      const businessId = req.params.businessId;
      if (!z.string().uuid().safeParse(businessId).success) return res.status(400).json({ error: 'Invalid business ID' });
      if (req.user.role === 'super_admin') return next();
      const membership = await pool.query(
        'SELECT role FROM business_memberships WHERE business_id=$1 AND user_id=$2',
        [businessId, req.user.id],
      );
      const membershipRole = membership.rows[0]?.role;
      if (!membershipRole) return res.status(403).json({ error: 'You cannot access this business' });
      if (!allowedMembershipRoles.includes(membershipRole)) {
        return res.status(403).json({ error: 'Your business role does not allow this action' });
      }
      next();
    };
  }

  app.post('/api/auth/register', async (req, res) => {
    const schema = z.object({
      email: z.string().email().max(255),
      password: z.string().min(12).max(128),
      name: z.string().trim().min(2).max(255),
      businessName: z.string().trim().min(2).max(255),
      category: z.string().trim().min(2).max(100),
      phone: z.string().trim().max(32).optional(),
      whatsapp: z.string().trim().max(32).optional(),
      address: z.string().trim().max(255).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid registration data', issues: parsed.error.issues });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const passwordHash = await bcrypt.hash(parsed.data.password, 12);
      const baseSlug = slugify(parsed.data.businessName);
      if (!baseSlug) throw new Error('A valid business name is required');
      let slug = baseSlug;
      for (let suffix = 1; suffix < 1000; suffix++) {
        const check = await client.query('SELECT 1 FROM businesses WHERE slug=$1', [slug]);
        if (check.rowCount === 0) break;
        slug = `${baseSlug}-${suffix}`;
      }
      const user = await client.query(
        `INSERT INTO users(email,password_hash,name,role,status)
         VALUES($1,$2,$3,'business_owner','active') RETURNING id`,
        [parsed.data.email.toLowerCase(), passwordHash, parsed.data.name],
      );
      const business = await client.query(
        `INSERT INTO businesses(slug,name,category,status,phone,whatsapp,address,city)
         VALUES($1,$2,$3,'pending',$4,$5,$6,'Jimma, Ethiopia') RETURNING id`,
        [slug, parsed.data.businessName, parsed.data.category, parsed.data.phone || null, parsed.data.whatsapp || null, parsed.data.address || null],
      );
      await client.query(
        `INSERT INTO business_memberships(business_id,user_id,role) VALUES($1,$2,'owner')`,
        [business.rows[0].id, user.rows[0].id],
      );
      await client.query(
        `INSERT INTO subscriptions(business_id,tier,status) VALUES($1,'STANDARD','pending')`,
        [business.rows[0].id],
      );
      await client.query(
        `INSERT INTO audit_logs(actor_user_id,business_id,action,details,ip_address)
         VALUES($1,$2,'BUSINESS_REGISTERED',$3::jsonb,$4::inet)`,
        [user.rows[0].id, business.rows[0].id, JSON.stringify({ slug }), req.ip || null],
      );
      await client.query('COMMIT');
      res.status(201).json({ id: business.rows[0].id, slug, status: 'pending' });
    } catch (error: any) {
      await client.query('ROLLBACK');
      if (error.code === '23505') return res.status(409).json({ error: 'Email or business identifier already exists' });
      return res.status(500).json({ error: 'Registration failed' });
    } finally {
      client.release();
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const parsed = z.object({ email: z.string().email().max(255), password: z.string().min(1).max(128) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid login data' });

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const sourceIp = req.ip || req.socket.remoteAddress || 'unknown';
    const emailIpHash = hashLoginIdentifier('email-ip:' + normalizedEmail + ':' + sourceIp);
    const ipHash = hashLoginIdentifier('ip:' + sourceIp);
    const throttle = await pool.query(
      'SELECT identifier_hash FROM login_attempt_limits WHERE identifier_hash=ANY($1::varchar[]) AND locked_until>now()',
      [[emailIpHash, ipHash]],
    );
    if (throttle.rows[0]) {
      res.setHeader('Retry-After', '900');
      return res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
    }

    const result = await pool.query(
      'SELECT id,email,name,password_hash,role,status FROM users WHERE lower(email)=lower($1)',
      [parsed.data.email],
    );
    const user = result.rows[0];
    if (!user || user.status !== 'active' || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
      for (const [attemptKey, maximumAttempts] of [[emailIpHash, 10], [ipHash, 50]] as const) {
        await pool.query(
          `INSERT INTO login_attempt_limits(identifier_hash,max_attempts,failed_attempts,window_started_at)
           VALUES($1,$2,1,now())
           ON CONFLICT(identifier_hash) DO UPDATE SET
             failed_attempts = CASE
               WHEN login_attempt_limits.window_started_at <= now()-interval '15 minutes' THEN 1
               ELSE login_attempt_limits.failed_attempts+1
             END,
             window_started_at = CASE
               WHEN login_attempt_limits.window_started_at <= now()-interval '15 minutes' THEN now()
               ELSE login_attempt_limits.window_started_at
             END,
             locked_until = CASE
               WHEN (CASE
                 WHEN login_attempt_limits.window_started_at <= now()-interval '15 minutes' THEN 1
                 ELSE login_attempt_limits.failed_attempts+1
               END) >= login_attempt_limits.max_attempts THEN now()+interval '15 minutes'
               ELSE NULL
             END,
             max_attempts = EXCLUDED.max_attempts,
             updated_at = now()`,
          [attemptKey, maximumAttempts],
        );
      }
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    await pool.query('DELETE FROM login_attempt_limits WHERE identifier_hash=$1', [emailIpHash]);
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 12 * 60 * 60 * 1000);
    await pool.query(
      'INSERT INTO sessions(id_hash,user_id,expires_at) VALUES($1,$2,$3)',
      [hashToken(token), user.id, expires],
    );
    res.setHeader('Set-Cookie', serializeCookie(sessionCookie, token, { expires }));
    return res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
  });

  app.post('/api/auth/logout', requireAuth, async (req, res) => {
    const token = readCookie(req, sessionCookie);
    if (token) await pool.query('DELETE FROM sessions WHERE id_hash=$1', [hashToken(token)]);
    res.setHeader('Set-Cookie', serializeCookie(sessionCookie, '', { expires: new Date(0) }));
    res.status(204).end();
  });

  app.get('/api/auth/me', requireAuth, (req, res) => res.json(req.user));

  app.post('/api/auth/password-reset/request', async (req, res) => {
    const parsed = z.object({ email: z.string().email() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid email' });
    const result = await pool.query('SELECT id FROM users WHERE lower(email)=lower($1)', [parsed.data.email]);
    if (result.rows[0]) {
      const token = crypto.randomBytes(32).toString('hex');
      await pool.query(
        'INSERT INTO password_reset_tokens(id_hash,user_id,expires_at) VALUES($1,$2,$3)',
        [hashToken(token), result.rows[0].id, new Date(Date.now() + 30 * 60 * 1000)],
      );
      if (process.env.RESET_TOKEN_LOG === 'true') console.log(`Password reset token: ${token}`);
    }
    res.json({ message: 'If the account exists, reset instructions have been prepared.' });
  });

  app.post('/api/auth/password-reset/confirm', async (req, res) => {
    const parsed = z.object({ token: z.string().min(32).max(128), password: z.string().min(12).max(128) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid reset data' });
    const tokenHash = hashToken(parsed.data.token);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        'SELECT user_id FROM password_reset_tokens WHERE id_hash=$1 AND used_at IS NULL AND expires_at>now() FOR UPDATE',
        [tokenHash],
      );
      if (!result.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Reset token is invalid or expired' });
      }
      await client.query('UPDATE users SET password_hash=$1,updated_at=now() WHERE id=$2',
        [await bcrypt.hash(parsed.data.password, 12), result.rows[0].user_id]);
      await client.query('UPDATE password_reset_tokens SET used_at=now() WHERE id_hash=$1', [tokenHash]);
      await client.query('DELETE FROM sessions WHERE user_id=$1', [result.rows[0].user_id]);
      await client.query('COMMIT');
      res.json({ ok: true });
    } catch {
      await client.query('ROLLBACK');
      res.status(500).json({ error: 'Password reset failed' });
    } finally {
      client.release();
    }
  });

  app.get('/api/public/menus/:slug', async (req, res) => {
    const slug = z.string().regex(/^[a-z0-9-]+$/).max(80).safeParse(req.params.slug);
    if (!slug.success) return res.status(404).json({ error: 'Menu unavailable' });
    const business = await pool.query(
      `SELECT id,slug,name,tagline,category,status,address,city,phone,whatsapp,email,description,opening_hours,logo_url,cover_url,languages,theme
       FROM businesses WHERE slug=$1`,
      [slug.data],
    );
    if (!business.rows[0]) return res.status(404).json({ error: 'Menu not found' });
    if (business.rows[0].status !== 'active') return res.status(404).json({ error: 'Menu unavailable' });
    const result = await pool.query(
      `SELECT c.id,c.name,c.description,c.display_order,c.is_active,
              COALESCE(json_agg(p ORDER BY p.display_order,p.created_at)
                FILTER (WHERE p.id IS NOT NULL), '[]') AS products
       FROM menu_categories c
       LEFT JOIN menu_products p ON p.category_id=c.id
       WHERE c.business_id=$1 AND c.is_active=true
       GROUP BY c.id
       ORDER BY c.display_order,c.created_at`,
      [business.rows[0].id],
    );
    const categories = result.rows.map((row, categoryIndex) => ({
      name: row.name,
      description: row.description,
      displayOrder: row.display_order,
      isActive: row.is_active,
      products: row.products.map((product: any, productIndex: number) => ({
        name: product.name,
        description: product.description,
        priceETB: product.price_etb,
        promotionalPriceETB: product.promotional_price_etb,
        image: product.image_url,
        videoUrl: product.video_url,
        isAvailable: product.is_available,
        isRecommended: product.is_recommended,
        isPopular: product.is_popular,
        tags: product.tags,
        ingredients: product.ingredients,
        allergens: product.allergens,
      })),
    }));
    const safeBusiness = {
      slug: business.rows[0].slug,
      name: business.rows[0].name,
      tagline: business.rows[0].tagline,
      category: business.rows[0].category,
      address: business.rows[0].address,
      city: business.rows[0].city,
      phone: business.rows[0].phone,
      whatsapp: business.rows[0].whatsapp,
      description: business.rows[0].description,
      opening_hours: business.rows[0].opening_hours,
      logo_url: business.rows[0].logo_url,
      cover_url: business.rows[0].cover_url,
      languages: business.rows[0].languages,
      theme: business.rows[0].theme,
    };
    return res.json({ business: safeBusiness, categories });
  });

  app.get('/api/public/businesses', async (_req, res) => {
    const result = await pool.query(
      `SELECT slug,name,tagline,category,address,city,phone,whatsapp,description,opening_hours,logo_url,cover_url,languages,theme
       FROM businesses WHERE status='active' ORDER BY created_at DESC LIMIT 100`,
    );
    res.json(result.rows);
  });

  app.get('/api/me/businesses', requireAuth, async (req, res) => {
    const result = await pool.query(
      `SELECT b.*, m.role AS membership_role
       FROM business_memberships m JOIN businesses b ON b.id=m.business_id
       WHERE m.user_id=$1 ORDER BY b.created_at DESC`,
      [req.user?.id],
    );
    res.json(result.rows);
  });

  app.get('/api/businesses/:businessId', requireAuth, requireBusinessOwner(), async (req, res) => {
    const result = await pool.query('SELECT * FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Business not found' });
    res.json(result.rows[0]);
  });

  app.get('/api/businesses/:businessId/categories', requireAuth, requireBusinessOwner(), async (req, res) => {
    const result = await pool.query(
      'SELECT * FROM menu_categories WHERE business_id=$1 ORDER BY display_order,created_at',
      [req.params.businessId],
    );
    res.json(result.rows);
  });

  app.post('/api/businesses/:businessId/categories', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const parsed = z.object({
      name: z.record(z.string(), z.string()).refine((value: any) => value.en),
      description: z.record(z.string(), z.string()).optional(),
      displayOrder: z.number().int().min(0).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid category data' });
    const result = await pool.query(
      `INSERT INTO menu_categories(business_id,name,description,display_order)
       VALUES($1,$2,$3,$4) RETURNING *`,
      [req.params.businessId, JSON.stringify(parsed.data.name), parsed.data.description ? JSON.stringify(parsed.data.description) : null, parsed.data.displayOrder || 0],
    );
    res.status(201).json(result.rows[0]);
  });

  app.patch('/api/businesses/:businessId/categories/:categoryId', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const parsed = z.object({
      name: z.record(z.string(), z.string()).refine((value: any) => value.en).optional(),
      description: z.record(z.string(), z.string()).optional(),
      displayOrder: z.number().int().min(0).optional(),
      isActive: z.boolean().optional(),
    }).strict().safeParse(req.body);
    if (!parsed.success || Object.keys(parsed.data || {}).length === 0) return res.status(400).json({ error: 'Invalid category update' });
    const values: unknown[] = [req.params.businessId, req.params.categoryId];
    const assignments: string[] = [];
    const fields = [
      ['name', 'name', (value: any) => JSON.stringify(value)],
      ['description', 'description', (value: any) => JSON.stringify(value)],
      ['displayOrder', 'display_order', (value: any) => value],
      ['isActive', 'is_active', (value: any) => value],
    ] as const;
    for (const [input, column, transform] of fields) {
      const value = parsed.data[input as keyof typeof parsed.data];
      if (value !== undefined) {
        values.push(transform(value));
        assignments.push(column + '=, requireAuth, requireBusinessOwner(), async (req, res) => {
    const result = await pool.query(
      'SELECT * FROM menu_products WHERE business_id=$1 ORDER BY display_order,created_at',
      [req.params.businessId],
    );
    res.json(result.rows);
  });

  app.post('/api/businesses/:businessId/products', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const parsed = z.object({
      categoryId: z.string().uuid(),
      name: z.record(z.string(), z.string()).refine((value: any) => value.en),
      description: z.record(z.string(), z.string()).optional(),
      priceETB: z.number().nonnegative(),
      promotionalPriceETB: z.number().nonnegative().optional(),
      imageUrl: z.string().url().optional(),
      videoUrl: z.string().url().optional(),
      isAvailable: z.boolean().optional(),
      isRecommended: z.boolean().optional(),
      isPopular: z.boolean().optional(),
      tags: z.array(z.string()).optional(),
      ingredients: z.record(z.string(), z.array(z.string())).optional(),
      allergens: z.array(z.string()).optional(),
      displayOrder: z.number().int().min(0).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid product data' });
    const category = await pool.query(
      'SELECT 1 FROM menu_categories WHERE id=$1 AND business_id=$2',
      [parsed.data.categoryId, req.params.businessId],
    );
    if (category.rowCount === 0) return res.status(400).json({ error: 'Category does not belong to this business' });
    const result = await pool.query(
      `INSERT INTO menu_products(business_id,category_id,name,description,price_etb,promotional_price_etb,image_url,video_url,is_available,is_recommended,is_popular,tags,ingredients,allergens,display_order)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
      [
        req.params.businessId, parsed.data.categoryId, JSON.stringify(parsed.data.name),
        JSON.stringify(parsed.data.description || {}), parsed.data.priceETB,
        parsed.data.promotionalPriceETB || null, parsed.data.imageUrl || null, parsed.data.videoUrl || null,
        parsed.data.isAvailable ?? true, parsed.data.isRecommended ?? false, parsed.data.isPopular ?? false,
        JSON.stringify(parsed.data.tags || []), JSON.stringify(parsed.data.ingredients || {}),
        JSON.stringify(parsed.data.allergens || []), parsed.data.displayOrder || 0,
      ],
    );
    res.status(201).json(result.rows[0]);
  });

  app.patch('/api/businesses/:businessId/products/:productId', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const parsed = z.object({
      categoryId: z.string().uuid().optional(),
      name: z.record(z.string(), z.string()).refine((value: any) => value.en).optional(),
      description: z.record(z.string(), z.string()).optional(),
      priceETB: z.number().nonnegative().optional(),
      promotionalPriceETB: z.number().nonnegative().nullable().optional(),
      imageUrl: z.string().url().nullable().optional(),
      videoUrl: z.string().url().nullable().optional(),
      isAvailable: z.boolean().optional(),
      isRecommended: z.boolean().optional(),
      isPopular: z.boolean().optional(),
      tags: z.array(z.string()).optional(),
      ingredients: z.record(z.string(), z.array(z.string())).optional(),
      allergens: z.array(z.string()).optional(),
      displayOrder: z.number().int().min(0).optional(),
    }).strict().safeParse(req.body);
    if (!parsed.success || Object.keys(parsed.data || {}).length === 0) return res.status(400).json({ error: 'Invalid product update' });
    if (parsed.data.categoryId) {
      const category = await pool.query(
        'SELECT 1 FROM menu_categories WHERE id=$1 AND business_id=$2',
        [parsed.data.categoryId, req.params.businessId],
      );
      if (!category.rowCount) return res.status(400).json({ error: 'Category does not belong to this business' });
    }
    const mapping = [
      ['categoryId', 'category_id', (value: any) => value],
      ['name', 'name', (value: any) => JSON.stringify(value)],
      ['description', 'description', (value: any) => JSON.stringify(value)],
      ['priceETB', 'price_etb', (value: any) => value],
      ['promotionalPriceETB', 'promotional_price_etb', (value: any) => value],
      ['imageUrl', 'image_url', (value: any) => value],
      ['videoUrl', 'video_url', (value: any) => value],
      ['isAvailable', 'is_available', (value: any) => value],
      ['isRecommended', 'is_recommended', (value: any) => value],
      ['isPopular', 'is_popular', (value: any) => value],
      ['tags', 'tags', (value: any) => JSON.stringify(value)],
      ['ingredients', 'ingredients', (value: any) => JSON.stringify(value)],
      ['allergens', 'allergens', (value: any) => JSON.stringify(value)],
      ['displayOrder', 'display_order', (value: any) => value],
    ] as const;
    const values: unknown[] = [req.params.businessId, req.params.productId];
    const assignments: string[] = [];
    for (const [input, column, transform] of mapping) {
      const value = parsed.data[input as keyof typeof parsed.data];
      if (value !== undefined) {
        values.push(transform(value));
        assignments.push(column + '=, requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const business = await pool.query('SELECT slug FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!business.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const publicUrl = `${base}/m/${business.rows[0].slug}`;
    await pool.query(
      'INSERT INTO qr_codes(business_id,public_url,format,created_by) VALUES($1,$2,$3,$4)',
      [req.params.businessId, publicUrl, 'SVG', req.user?.id || null],
    );
    res.type('image/svg+xml').send(await QRCode.toString(publicUrl, { type: 'svg', errorCorrectionLevel: 'H', margin: 2 }));
  });

  app.get('/api/businesses/:businessId/qr.png', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const business = await pool.query('SELECT slug FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!business.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const publicUrl = `${base}/m/${business.rows[0].slug}`;
    await pool.query(
      'INSERT INTO qr_codes(business_id,public_url,format,created_by) VALUES($1,$2,$3,$4)',
      [req.params.businessId, publicUrl, 'PNG', req.user?.id || null],
    );
    const png = await QRCode.toBuffer(publicUrl, { type: 'png', errorCorrectionLevel: 'H', margin: 2, width: 1200 });
    res.type('image/png').send(png);
  });

  app.get('/api/admin/businesses', requireAdmin, async (_req, res) => {
    const result = await pool.query('SELECT * FROM businesses ORDER BY created_at DESC');
    res.json(result.rows);
  });

  app.patch('/api/admin/businesses/:businessId/status', requireAdmin, async (req, res) => {
    const parsed = z.object({ status: z.enum(['active', 'pending', 'suspended', 'rejected']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
    const id = z.string().uuid().safeParse(req.params.businessId);
    if (!id.success) return res.status(400).json({ error: 'Invalid business ID' });
    const result = await pool.query(
      'UPDATE businesses SET status=$1,updated_at=now() WHERE id=$2 RETURNING *',
      [parsed.data.status, id.data],
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Business not found' });
    await pool.query(
      'INSERT INTO audit_logs(actor_user_id,business_id,action,details) VALUES($1,$2,$3,$4)',
      [req.user?.id, id.data, 'BUSINESS_STATUS_CHANGED', JSON.stringify({ status: parsed.data.status })],
    );
    res.json(result.rows[0]);
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
  return app;
}
 + values.length);
      }
    }
    const result = await pool.query(
      'UPDATE menu_categories SET ' + assignments.join(',') + ' WHERE business_id=$1 AND id=$2 RETURNING *',
      values,
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Category not found' });
    res.json(result.rows[0]);
  });

  app.delete('/api/businesses/:businessId/categories/:categoryId', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const category = await pool.query(
      'SELECT id FROM menu_categories WHERE business_id=$1 AND id=$2',
      [req.params.businessId, req.params.categoryId],
    );
    if (!category.rows[0]) return res.status(404).json({ error: 'Category not found' });
    const products = await pool.query(
      'SELECT 1 FROM menu_products WHERE business_id=$1 AND category_id=$2 LIMIT 1',
      [req.params.businessId, req.params.categoryId],
    );
    if (products.rowCount) return res.status(409).json({ error: 'Move or delete this category’s products before deleting the category' });
    await pool.query('DELETE FROM menu_categories WHERE business_id=$1 AND id=$2', [req.params.businessId, req.params.categoryId]);
    res.status(204).end();
  });

  app.get('/api/businesses/:businessId/products', requireAuth, requireBusinessOwner(), async (req, res) => {
    const result = await pool.query(
      'SELECT * FROM menu_products WHERE business_id=$1 ORDER BY display_order,created_at',
      [req.params.businessId],
    );
    res.json(result.rows);
  });

  app.post('/api/businesses/:businessId/products', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const parsed = z.object({
      categoryId: z.string().uuid(),
      name: z.record(z.string(), z.string()).refine((value: any) => value.en),
      description: z.record(z.string(), z.string()).optional(),
      priceETB: z.number().nonnegative(),
      promotionalPriceETB: z.number().nonnegative().optional(),
      imageUrl: z.string().url().optional(),
      videoUrl: z.string().url().optional(),
      isAvailable: z.boolean().optional(),
      isRecommended: z.boolean().optional(),
      isPopular: z.boolean().optional(),
      tags: z.array(z.string()).optional(),
      ingredients: z.record(z.string(), z.array(z.string())).optional(),
      allergens: z.array(z.string()).optional(),
      displayOrder: z.number().int().min(0).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid product data' });
    const category = await pool.query(
      'SELECT 1 FROM menu_categories WHERE id=$1 AND business_id=$2',
      [parsed.data.categoryId, req.params.businessId],
    );
    if (category.rowCount === 0) return res.status(400).json({ error: 'Category does not belong to this business' });
    const result = await pool.query(
      `INSERT INTO menu_products(business_id,category_id,name,description,price_etb,promotional_price_etb,image_url,video_url,is_available,is_recommended,is_popular,tags,ingredients,allergens,display_order)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
      [
        req.params.businessId, parsed.data.categoryId, JSON.stringify(parsed.data.name),
        JSON.stringify(parsed.data.description || {}), parsed.data.priceETB,
        parsed.data.promotionalPriceETB || null, parsed.data.imageUrl || null, parsed.data.videoUrl || null,
        parsed.data.isAvailable ?? true, parsed.data.isRecommended ?? false, parsed.data.isPopular ?? false,
        JSON.stringify(parsed.data.tags || []), JSON.stringify(parsed.data.ingredients || {}),
        JSON.stringify(parsed.data.allergens || []), parsed.data.displayOrder || 0,
      ],
    );
    res.status(201).json(result.rows[0]);
  });

  app.get('/api/businesses/:businessId/qr.svg', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const business = await pool.query('SELECT slug FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!business.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const publicUrl = `${base}/m/${business.rows[0].slug}`;
    await pool.query(
      'INSERT INTO qr_codes(business_id,public_url,format,created_by) VALUES($1,$2,$3,$4)',
      [req.params.businessId, publicUrl, 'SVG', req.user?.id || null],
    );
    res.type('image/svg+xml').send(await QRCode.toString(publicUrl, { type: 'svg', errorCorrectionLevel: 'H', margin: 2 }));
  });

  app.get('/api/businesses/:businessId/qr.png', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const business = await pool.query('SELECT slug FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!business.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const publicUrl = `${base}/m/${business.rows[0].slug}`;
    await pool.query(
      'INSERT INTO qr_codes(business_id,public_url,format,created_by) VALUES($1,$2,$3,$4)',
      [req.params.businessId, publicUrl, 'PNG', req.user?.id || null],
    );
    const png = await QRCode.toBuffer(publicUrl, { type: 'png', errorCorrectionLevel: 'H', margin: 2, width: 1200 });
    res.type('image/png').send(png);
  });

  app.get('/api/admin/businesses', requireAdmin, async (_req, res) => {
    const result = await pool.query('SELECT * FROM businesses ORDER BY created_at DESC');
    res.json(result.rows);
  });

  app.patch('/api/admin/businesses/:businessId/status', requireAdmin, async (req, res) => {
    const parsed = z.object({ status: z.enum(['active', 'pending', 'suspended', 'rejected']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
    const id = z.string().uuid().safeParse(req.params.businessId);
    if (!id.success) return res.status(400).json({ error: 'Invalid business ID' });
    const result = await pool.query(
      'UPDATE businesses SET status=$1,updated_at=now() WHERE id=$2 RETURNING *',
      [parsed.data.status, id.data],
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Business not found' });
    await pool.query(
      'INSERT INTO audit_logs(actor_user_id,business_id,action,details) VALUES($1,$2,$3,$4)',
      [req.user?.id, id.data, 'BUSINESS_STATUS_CHANGED', JSON.stringify({ status: parsed.data.status })],
    );
    res.json(result.rows[0]);
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
  return app;
}
 + values.length);
      }
    }
    const result = await pool.query(
      'UPDATE menu_products SET ' + assignments.join(',') + ' WHERE business_id=$1 AND id=$2 RETURNING *',
      values,
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Product not found' });
    res.json(result.rows[0]);
  });

  app.delete('/api/businesses/:businessId/products/:productId', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const result = await pool.query(
      'DELETE FROM menu_products WHERE business_id=$1 AND id=$2 RETURNING id',
      [req.params.businessId, req.params.productId],
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Product not found' });
    res.status(204).end();
  });

  app.get('/api/businesses/:businessId/qr.svg', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const business = await pool.query('SELECT slug FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!business.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const publicUrl = `${base}/m/${business.rows[0].slug}`;
    await pool.query(
      'INSERT INTO qr_codes(business_id,public_url,format,created_by) VALUES($1,$2,$3,$4)',
      [req.params.businessId, publicUrl, 'SVG', req.user?.id || null],
    );
    res.type('image/svg+xml').send(await QRCode.toString(publicUrl, { type: 'svg', errorCorrectionLevel: 'H', margin: 2 }));
  });

  app.get('/api/businesses/:businessId/qr.png', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const business = await pool.query('SELECT slug FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!business.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const publicUrl = `${base}/m/${business.rows[0].slug}`;
    await pool.query(
      'INSERT INTO qr_codes(business_id,public_url,format,created_by) VALUES($1,$2,$3,$4)',
      [req.params.businessId, publicUrl, 'PNG', req.user?.id || null],
    );
    const png = await QRCode.toBuffer(publicUrl, { type: 'png', errorCorrectionLevel: 'H', margin: 2, width: 1200 });
    res.type('image/png').send(png);
  });

  app.get('/api/admin/businesses', requireAdmin, async (_req, res) => {
    const result = await pool.query('SELECT * FROM businesses ORDER BY created_at DESC');
    res.json(result.rows);
  });

  app.patch('/api/admin/businesses/:businessId/status', requireAdmin, async (req, res) => {
    const parsed = z.object({ status: z.enum(['active', 'pending', 'suspended', 'rejected']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
    const id = z.string().uuid().safeParse(req.params.businessId);
    if (!id.success) return res.status(400).json({ error: 'Invalid business ID' });
    const result = await pool.query(
      'UPDATE businesses SET status=$1,updated_at=now() WHERE id=$2 RETURNING *',
      [parsed.data.status, id.data],
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Business not found' });
    await pool.query(
      'INSERT INTO audit_logs(actor_user_id,business_id,action,details) VALUES($1,$2,$3,$4)',
      [req.user?.id, id.data, 'BUSINESS_STATUS_CHANGED', JSON.stringify({ status: parsed.data.status })],
    );
    res.json(result.rows[0]);
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
  return app;
}
 + values.length);
      }
    }
    const result = await pool.query(
      'UPDATE menu_categories SET ' + assignments.join(',') + ' WHERE business_id=$1 AND id=$2 RETURNING *',
      values,
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Category not found' });
    res.json(result.rows[0]);
  });

  app.delete('/api/businesses/:businessId/categories/:categoryId', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const category = await pool.query(
      'SELECT id FROM menu_categories WHERE business_id=$1 AND id=$2',
      [req.params.businessId, req.params.categoryId],
    );
    if (!category.rows[0]) return res.status(404).json({ error: 'Category not found' });
    const products = await pool.query(
      'SELECT 1 FROM menu_products WHERE business_id=$1 AND category_id=$2 LIMIT 1',
      [req.params.businessId, req.params.categoryId],
    );
    if (products.rowCount) return res.status(409).json({ error: 'Move or delete this category’s products before deleting the category' });
    await pool.query('DELETE FROM menu_categories WHERE business_id=$1 AND id=$2', [req.params.businessId, req.params.categoryId]);
    res.status(204).end();
  });

  app.get('/api/businesses/:businessId/products', requireAuth, requireBusinessOwner(), async (req, res) => {
    const result = await pool.query(
      'SELECT * FROM menu_products WHERE business_id=$1 ORDER BY display_order,created_at',
      [req.params.businessId],
    );
    res.json(result.rows);
  });

  app.post('/api/businesses/:businessId/products', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const parsed = z.object({
      categoryId: z.string().uuid(),
      name: z.record(z.string(), z.string()).refine((value: any) => value.en),
      description: z.record(z.string(), z.string()).optional(),
      priceETB: z.number().nonnegative(),
      promotionalPriceETB: z.number().nonnegative().optional(),
      imageUrl: z.string().url().optional(),
      videoUrl: z.string().url().optional(),
      isAvailable: z.boolean().optional(),
      isRecommended: z.boolean().optional(),
      isPopular: z.boolean().optional(),
      tags: z.array(z.string()).optional(),
      ingredients: z.record(z.string(), z.array(z.string())).optional(),
      allergens: z.array(z.string()).optional(),
      displayOrder: z.number().int().min(0).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid product data' });
    const category = await pool.query(
      'SELECT 1 FROM menu_categories WHERE id=$1 AND business_id=$2',
      [parsed.data.categoryId, req.params.businessId],
    );
    if (category.rowCount === 0) return res.status(400).json({ error: 'Category does not belong to this business' });
    const result = await pool.query(
      `INSERT INTO menu_products(business_id,category_id,name,description,price_etb,promotional_price_etb,image_url,video_url,is_available,is_recommended,is_popular,tags,ingredients,allergens,display_order)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
      [
        req.params.businessId, parsed.data.categoryId, JSON.stringify(parsed.data.name),
        JSON.stringify(parsed.data.description || {}), parsed.data.priceETB,
        parsed.data.promotionalPriceETB || null, parsed.data.imageUrl || null, parsed.data.videoUrl || null,
        parsed.data.isAvailable ?? true, parsed.data.isRecommended ?? false, parsed.data.isPopular ?? false,
        JSON.stringify(parsed.data.tags || []), JSON.stringify(parsed.data.ingredients || {}),
        JSON.stringify(parsed.data.allergens || []), parsed.data.displayOrder || 0,
      ],
    );
    res.status(201).json(result.rows[0]);
  });

  app.get('/api/businesses/:businessId/qr.svg', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const business = await pool.query('SELECT slug FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!business.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const publicUrl = `${base}/m/${business.rows[0].slug}`;
    await pool.query(
      'INSERT INTO qr_codes(business_id,public_url,format,created_by) VALUES($1,$2,$3,$4)',
      [req.params.businessId, publicUrl, 'SVG', req.user?.id || null],
    );
    res.type('image/svg+xml').send(await QRCode.toString(publicUrl, { type: 'svg', errorCorrectionLevel: 'H', margin: 2 }));
  });

  app.get('/api/businesses/:businessId/qr.png', requireAuth, requireBusinessOwner(['owner', 'manager']), async (req, res) => {
    const business = await pool.query('SELECT slug FROM businesses WHERE id=$1', [req.params.businessId]);
    if (!business.rows[0]) return res.status(404).json({ error: 'Business not found' });
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const publicUrl = `${base}/m/${business.rows[0].slug}`;
    await pool.query(
      'INSERT INTO qr_codes(business_id,public_url,format,created_by) VALUES($1,$2,$3,$4)',
      [req.params.businessId, publicUrl, 'PNG', req.user?.id || null],
    );
    const png = await QRCode.toBuffer(publicUrl, { type: 'png', errorCorrectionLevel: 'H', margin: 2, width: 1200 });
    res.type('image/png').send(png);
  });

  app.get('/api/admin/businesses', requireAdmin, async (_req, res) => {
    const result = await pool.query('SELECT * FROM businesses ORDER BY created_at DESC');
    res.json(result.rows);
  });

  app.patch('/api/admin/businesses/:businessId/status', requireAdmin, async (req, res) => {
    const parsed = z.object({ status: z.enum(['active', 'pending', 'suspended', 'rejected']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
    const id = z.string().uuid().safeParse(req.params.businessId);
    if (!id.success) return res.status(400).json({ error: 'Invalid business ID' });
    const result = await pool.query(
      'UPDATE businesses SET status=$1,updated_at=now() WHERE id=$2 RETURNING *',
      [parsed.data.status, id.data],
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Business not found' });
    await pool.query(
      'INSERT INTO audit_logs(actor_user_id,business_id,action,details) VALUES($1,$2,$3,$4)',
      [req.user?.id, id.data, 'BUSINESS_STATUS_CHANGED', JSON.stringify({ status: parsed.data.status })],
    );
    res.json(result.rows[0]);
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
  return app;
}

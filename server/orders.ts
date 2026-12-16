import crypto from 'node:crypto';
import express, { type Request, type Response, type NextFunction, type RequestHandler } from 'express';
import { z } from 'zod';

type BusinessAccess = (roles?: Array<'owner' | 'manager' | 'staff'>) => RequestHandler;

const asyncRoute = (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { void handler(req, res, next).catch(next); };

const orderStatusTransitions: Record<string, string[]> = {
  pending: ['accepted', 'rejected', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed'],
  completed: [],
  rejected: [],
  cancelled: [],
};

function trackingHash(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createOrderRouter(requireAuth: RequestHandler, requireBusinessOwner: BusinessAccess) {
  const router = express.Router();

  // Guest checkout: prices and product availability are always re-read from PostgreSQL.
  router.post('/public/menus/:slug/orders', asyncRoute(async (req, res) => {
    const parsed = z.object({
      customerName: z.string().trim().min(2).max(120),
      customerPhone: z.string().trim().min(7).max(32),
      orderType: z.enum(['pickup', 'dine_in']),
      tableNumber: z.string().trim().max(32).optional(),
      notes: z.string().trim().max(500).optional(),
      items: z.array(z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
        notes: z.string().trim().max(250).optional(),
      }).strict()).min(1).max(30),
    }).strict().superRefine((value, ctx) => {
      if (value.orderType === 'dine_in' && !value.tableNumber) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tableNumber'], message: 'Table number is required for dine-in orders' });
      }
      if (value.orderType === 'pickup' && value.tableNumber) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tableNumber'], message: 'Table number is only used for dine-in orders' });
      }
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid order details' });

    const slug = z.string().regex(/^[a-z0-9-]+$/).max(80).safeParse(req.params.slug);
    if (!slug.success) return res.status(404).json({ error: 'Menu unavailable' });

    const quantities = new Map<string, { quantity: number; notes?: string }>();
    for (const item of parsed.data.items) {
      const current = quantities.get(item.productId);
      if (current) current.quantity += item.quantity;
      else quantities.set(item.productId, { quantity: item.quantity, notes: item.notes });
    }
    if ([...quantities.values()].some(item => item.quantity > 50)) {
      return res.status(400).json({ error: 'An item quantity cannot exceed 50' });
    }

    const productIds = [...quantities.keys()];
    const products = await req.db!.query(
      `SELECT b.id AS business_id,p.id,p.name,p.price_etb,p.promotional_price_etb
       FROM businesses b
       JOIN subscriptions s ON s.business_id=b.id AND s.status='active' AND s.expires_at>now()
       JOIN menu_products p ON p.business_id=b.id
       WHERE b.slug=$1 AND b.status='active' AND p.id=ANY($2::uuid[]) AND p.is_available=true`,
      [slug.data, productIds],
    );
    if (products.rowCount !== productIds.length) {
      return res.status(409).json({ error: 'One or more menu items are unavailable. Refresh the menu and try again.' });
    }

    const businessId = products.rows[0].business_id as string;
    if (products.rows.some((product: any) => product.business_id !== businessId)) {
      return res.status(400).json({ error: 'Order items must belong to one business' });
    }

    const lineItems = products.rows.map((product: any) => {
      const requested = quantities.get(product.id)!;
      const unitPrice = Number(product.promotional_price_etb ?? product.price_etb);
      return {
        productId: product.id,
        name: product.name,
        unitPrice,
        quantity: requested.quantity,
        lineTotal: Math.round(unitPrice * requested.quantity * 100) / 100,
        notes: requested.notes || null,
      };
    });
    const total = Math.round(lineItems.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
    if (!Number.isFinite(total) || total <= 0 || total > 10000000) {
      return res.status(400).json({ error: 'Order total is outside the supported range' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = trackingHash(token);
    await req.db!.query("SELECT set_config('amal.order_tracking_hash',$1,true)", [tokenHash]);
    const created = await req.db!.query(
      `INSERT INTO orders(business_id,customer_name,customer_phone,order_type,table_number,customer_notes,subtotal_etb,total_etb,tracking_token_hash)
       VALUES($1,$2,$3,$4,$5,$6,$7,$7,$8)
       RETURNING id,order_number,status,created_at,total_etb`,
      [businessId, parsed.data.customerName, parsed.data.customerPhone, parsed.data.orderType,
        parsed.data.tableNumber || null, parsed.data.notes || null, total, tokenHash],
    );
    const order = created.rows[0];
    for (const item of lineItems) {
      await req.db!.query(
        `INSERT INTO order_items(order_id,business_id,product_id,product_name,unit_price_etb,quantity,line_total_etb,item_notes)
         VALUES($1,$2,$3,$4::jsonb,$5,$6,$7,$8)`,
        [order.id, businessId, item.productId, JSON.stringify(item.name), item.unitPrice, item.quantity, item.lineTotal, item.notes],
      );
    }

    return res.status(201).json({
      id: order.id,
      orderNumber: `AMAL-${String(order.order_number).padStart(6, '0')}`,
      status: order.status,
      totalETB: Number(order.total_etb),
      createdAt: order.created_at,
      trackingToken: token,
      paymentInstruction: 'Pay the business directly using its published payment methods. AMAL does not collect or hold customer payments.',
    });
  }));

  // Guest tracking requires the high-entropy token returned at checkout.
  router.post('/public/orders/:orderId/track', asyncRoute(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.orderId);
    const body = z.object({ trackingToken: z.string().length(64) }).strict().safeParse(req.body);
    if (!id.success || !body.success) return res.status(404).json({ error: 'Order not found' });
    const hash = trackingHash(body.data.trackingToken);
    await req.db!.query("SELECT set_config('amal.order_tracking_hash',$1,true)", [hash]);
    const result = await req.db!.query(
      `SELECT id,order_number,customer_name,order_type,status,total_etb,created_at,updated_at
       FROM orders WHERE id=$1 AND tracking_token_hash=$2`,
      [id.data, hash],
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Order not found' });
    const items = await req.db!.query(
      'SELECT product_name,unit_price_etb,quantity,line_total_etb,item_notes FROM order_items WHERE order_id=$1 ORDER BY created_at',
      [id.data],
    );
    const order = result.rows[0];
    return res.json({
      id: order.id,
      orderNumber: `AMAL-${String(order.order_number).padStart(6, '0')}`,
      customerName: order.customer_name,
      orderType: order.order_type,
      status: order.status,
      totalETB: Number(order.total_etb),
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      items: items.rows.map((item: any) => ({
        name: item.product_name,
        unitPriceETB: Number(item.unit_price_etb),
        quantity: item.quantity,
        lineTotalETB: Number(item.line_total_etb),
        notes: item.item_notes,
      })),
    });
  }));

  router.get('/businesses/:businessId/orders', requireAuth, requireBusinessOwner(['owner', 'manager', 'staff']), asyncRoute(async (req, res) => {
    const query = z.object({
      status: z.enum(['pending','accepted','rejected','preparing','ready','completed','cancelled']).optional(),
      limit: z.coerce.number().int().min(1).max(100).default(50),
    }).safeParse(req.query);
    if (!query.success) return res.status(400).json({ error: 'Invalid order filters' });
    const result = await req.db!.query(
      `SELECT o.id,o.order_number,o.customer_name,o.customer_phone,o.order_type,o.table_number,
              o.customer_notes,o.status,o.total_etb,o.created_at,o.updated_at,
              COALESCE((SELECT json_agg(json_build_object(
                'id',i.id,'productName',i.product_name,'unitPriceETB',i.unit_price_etb,
                'quantity',i.quantity,'lineTotalETB',i.line_total_etb,'notes',i.item_notes
              ) ORDER BY i.created_at) FROM order_items i WHERE i.order_id=o.id),'[]'::json) AS items
       FROM orders o WHERE o.business_id=$1 AND ($2::text IS NULL OR o.status=$2)
       ORDER BY CASE WHEN o.status='pending' THEN 0 ELSE 1 END,o.created_at DESC
       LIMIT $3`,
      [req.params.businessId, query.data.status || null, query.data.limit],
    );
    return res.json(result.rows.map((order: any) => ({
      ...order,
      orderNumber: `AMAL-${String(order.order_number).padStart(6, '0')}`,
      totalETB: Number(order.total_etb),
    })));
  }));

  router.patch('/businesses/:businessId/orders/:orderId/status', requireAuth, requireBusinessOwner(['owner', 'manager', 'staff']), asyncRoute(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.orderId);
    const parsed = z.object({ status: z.enum(['accepted','rejected','preparing','ready','completed','cancelled']) }).strict().safeParse(req.body);
    if (!id.success || !parsed.success) return res.status(400).json({ error: 'Invalid order status update' });
    const current = await req.db!.query(
      'SELECT id,status FROM orders WHERE id=$1 AND business_id=$2 FOR UPDATE',
      [id.data, req.params.businessId],
    );
    if (!current.rows[0]) return res.status(404).json({ error: 'Order not found' });
    const previousStatus = current.rows[0].status as string;
    if (!orderStatusTransitions[previousStatus]?.includes(parsed.data.status)) {
      return res.status(409).json({ error: `Order cannot move from ${previousStatus} to ${parsed.data.status}` });
    }
    const updated = await req.db!.query(
      'UPDATE orders SET status=$3,updated_at=now() WHERE id=$1 AND business_id=$2 RETURNING id,status,updated_at',
      [id.data, req.params.businessId, parsed.data.status],
    );
    await req.db!.query(
      `INSERT INTO audit_logs(actor_user_id,business_id,action,details)
       VALUES($1,$2,'ORDER_STATUS_CHANGED',$3::jsonb)`,
      [req.user?.id, req.params.businessId, JSON.stringify({ orderId: id.data, from: previousStatus, to: parsed.data.status })],
    );
    return res.json(updated.rows[0]);
  }));

  return router;
}

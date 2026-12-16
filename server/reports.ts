import express, { type Request, type Response, type NextFunction, type RequestHandler } from 'express';
import { z } from 'zod';

type BusinessAccess = (roles?: Array<'owner' | 'manager' | 'staff'>) => RequestHandler;
const asyncRoute = (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { void handler(req, res, next).catch(next); };

const periodSchema = z.object({ days: z.coerce.number().int().refine(value => [7, 30, 90].includes(value)).default(7) });

export function createReportsRouter(requireAuth: RequestHandler, requireBusinessOwner: BusinessAccess) {
  const router = express.Router();

  router.get('/businesses/:businessId/reports', requireAuth, requireBusinessOwner(['owner', 'manager']), asyncRoute(async (req, res) => {
    const businessId = z.string().uuid().safeParse(req.params.businessId);
    const query = periodSchema.safeParse(req.query);
    if (!businessId.success || !query.success) return res.status(400).json({ error: 'Invalid report filters' });
    const days = query.data.days;

    const engagement = await req.db!.query(
      `SELECT
         COUNT(*) FILTER (WHERE event_type='menu_view')::int AS menu_views,
         COUNT(*) FILTER (WHERE event_type='qr_scan')::int AS qr_scans
       FROM menu_analytics_events
       WHERE business_id=$1 AND created_at >= now() - ($2::int * interval '1 day')`,
      [businessId.data, days],
    );

    const summary = await req.db!.query(
      `SELECT
         COUNT(*)::int AS total_orders,
         COUNT(*) FILTER (WHERE status='completed')::int AS completed_orders,
         COUNT(*) FILTER (WHERE status='pending')::int AS pending_orders,
         COUNT(*) FILTER (WHERE status IN ('rejected','cancelled'))::int AS cancelled_orders,
         COALESCE(SUM(total_etb) FILTER (WHERE status='completed'),0)::numeric(14,2) AS completed_sales_etb,
         COALESCE(AVG(total_etb) FILTER (WHERE status='completed'),0)::numeric(14,2) AS average_completed_order_etb
       FROM orders
       WHERE business_id=$1 AND created_at >= now() - ($2::int * interval '1 day')`,
      [businessId.data, days],
    );

    const daily = await req.db!.query(
      `WITH calendar AS (
         SELECT generate_series(
           (now() AT TIME ZONE 'Africa/Addis_Ababa')::date - ($2::int - 1),
           (now() AT TIME ZONE 'Africa/Addis_Ababa')::date,
           interval '1 day'
         )::date AS report_date
       )
       SELECT to_char(c.report_date,'YYYY-MM-DD') AS date,
              COUNT(o.id)::int AS orders,
              COALESCE(SUM(o.total_etb) FILTER (WHERE o.status='completed'),0)::numeric(14,2) AS completed_sales_etb
       FROM calendar c
       LEFT JOIN orders o ON o.business_id=$1
         AND (o.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date=c.report_date
       GROUP BY c.report_date ORDER BY c.report_date`,
      [businessId.data, days],
    );

    const topItems = await req.db!.query(
      `SELECT COALESCE(i.product_name->>'en', i.product_name->>'am', i.product_name->>'om', 'Menu item') AS name,
              SUM(i.quantity)::int AS quantity_sold,
              SUM(i.line_total_etb)::numeric(14,2) AS sales_etb
       FROM order_items i
       JOIN orders o ON o.id=i.order_id AND o.business_id=i.business_id
       WHERE o.business_id=$1 AND o.status='completed'
         AND o.created_at >= now() - ($2::int * interval '1 day')
       GROUP BY i.product_name
       ORDER BY quantity_sold DESC, sales_etb DESC
       LIMIT 5`,
      [businessId.data, days],
    );

    const row = summary.rows[0] || {};
    return res.json({
      periodDays: days,
      currency: 'ETB',
      summary: {
        totalOrders: Number(row.total_orders || 0),
        completedOrders: Number(row.completed_orders || 0),
        pendingOrders: Number(row.pending_orders || 0),
        cancelledOrders: Number(row.cancelled_orders || 0),
        completedSalesETB: Number(row.completed_sales_etb || 0),
        averageCompletedOrderETB: Number(row.average_completed_order_etb || 0),
        menuViews: Number(engagement.rows[0]?.menu_views || 0),
        qrScans: Number(engagement.rows[0]?.qr_scans || 0),
      },
      daily: daily.rows.map((item: any) => ({
        date: item.date,
        orders: Number(item.orders || 0),
        completedSalesETB: Number(item.completed_sales_etb || 0),
      })),
      topItems: topItems.rows.map((item: any) => ({
        name: item.name,
        quantitySold: Number(item.quantity_sold || 0),
        salesETB: Number(item.sales_etb || 0),
      })),
      definitions: {
        completedSales: 'Order value for completed orders only; this is not a payment settlement or proof of money received.',
        timezone: 'Africa/Addis_Ababa',
      },
    });
  }));

  return router;
}

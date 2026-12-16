import express, { type Request, type Response, type NextFunction, type RequestHandler } from 'express';
import { z } from 'zod';

type BusinessAccess = (roles?: Array<'owner' | 'manager' | 'staff'>) => any;
const asyncRoute = (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { void handler(req, res, next).catch(next); };

export function createSupportRouter(requireAuth: RequestHandler, requireAdmin: RequestHandler, requireBusinessOwner: BusinessAccess) {
  const router = express.Router();

  router.post('/businesses/:businessId/support-tickets', requireAuth, requireBusinessOwner(), asyncRoute(async (req, res) => {
    const parsed = z.object({
      subject: z.string().trim().min(4).max(180),
      message: z.string().trim().min(10).max(5000),
      priority: z.enum(['low','medium','high']).default('medium'),
    }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid support request' });
    const created = await req.db!.query(
      `INSERT INTO support_tickets(business_id,created_by,subject,message,priority)
       VALUES($1,$2,$3,$4,$5)
       RETURNING id,business_id,subject,message,priority,status,admin_response,created_at,updated_at`,
      [req.params.businessId, req.user!.id, parsed.data.subject, parsed.data.message, parsed.data.priority],
    );
    return res.status(201).json(created.rows[0]);
  }));

  router.get('/businesses/:businessId/support-tickets', requireAuth, requireBusinessOwner(), asyncRoute(async (req, res) => {
    const result = await req.db!.query(
      `SELECT id,subject,message,priority,status,admin_response,created_at,updated_at,resolved_at
       FROM support_tickets WHERE business_id=$1 ORDER BY created_at DESC LIMIT 100`,
      [req.params.businessId],
    );
    return res.json(result.rows);
  }));

  router.get('/admin/support-tickets', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
    const parsed = z.object({
      status: z.enum(['open','in_progress','resolved']).optional(),
      limit: z.coerce.number().int().min(1).max(200).default(100),
    }).safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid support ticket filters' });
    const result = await req.db!.query(
      `SELECT t.id,t.business_id,b.name AS business_name,t.subject,t.message,t.priority,t.status,
              t.admin_response,t.created_at,t.updated_at,t.resolved_at
       FROM support_tickets t JOIN businesses b ON b.id=t.business_id
       WHERE ($1::text IS NULL OR t.status=$1)
       ORDER BY CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,t.created_at ASC
       LIMIT $2`,
      [parsed.data.status || null, parsed.data.limit],
    );
    return res.json(result.rows);
  }));

  router.patch('/admin/support-tickets/:ticketId', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.ticketId);
    const parsed = z.object({
      status: z.enum(['open','in_progress','resolved']),
      adminResponse: z.string().trim().max(5000).nullable().optional(),
    }).strict().safeParse(req.body);
    if (!id.success || !parsed.success) return res.status(400).json({ error: 'Invalid support ticket update' });
    const result = await req.db!.query(
      `UPDATE support_tickets SET status=$2,admin_response=COALESCE($3,admin_response),
         resolved_at=CASE WHEN $2='resolved' THEN COALESCE(resolved_at,now()) ELSE NULL END,
         updated_at=now()
       WHERE id=$1 RETURNING id,business_id,subject,status,admin_response,updated_at,resolved_at`,
      [id.data, parsed.data.status, parsed.data.adminResponse ?? null],
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Support ticket not found' });
    await req.db!.query(
      `INSERT INTO audit_logs(actor_user_id,business_id,action,details)
       VALUES($1,$2,'SUPPORT_TICKET_UPDATED',$3::jsonb)`,
      [req.user!.id, result.rows[0].business_id, JSON.stringify({ ticketId: id.data, status: parsed.data.status })],
    );
    return res.json(result.rows[0]);
  }));

  return router;
}

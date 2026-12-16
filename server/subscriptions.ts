import express, { type Request, type Response, type NextFunction, type RequestHandler } from 'express';
import { z } from 'zod';

type BusinessAccess = (roles?: Array<'owner' | 'manager' | 'staff'>) => RequestHandler;
const asyncRoute = (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { void handler(req, res, next).catch(next); };

const paymentSchema = z.object({
  requestedTier: z.enum(['STANDARD', 'PREMIUM', 'PREMIUM++']),
  amountETB: z.number().positive().max(10000000),
  provider: z.enum(['TELEBIRR', 'CBE_BIRR', 'CBE_BANK', 'OTHER_BANK']),
  reference: z.string().trim().min(4).max(255),
  screenshotUrl: z.string().url().refine(value => value.startsWith('https://'), 'Payment evidence must use HTTPS').optional(),
  periodMonths: z.number().int().min(1).max(12).default(1),
});

export function createSubscriptionRouter(requireAuth: RequestHandler, requireAdmin: RequestHandler, requireBusinessOwner: BusinessAccess) {
  const router = express.Router();

  router.get('/businesses/:businessId/subscription', requireAuth, requireBusinessOwner(['owner']), asyncRoute(async (req, res) => {
    const [subscription, payments] = await Promise.all([
      req.db!.query(
        `SELECT tier,status,expires_at,created_at,updated_at
         FROM subscriptions WHERE business_id=$1`,
        [req.params.businessId],
      ),
      req.db!.query(
        `SELECT id,requested_tier,period_months,amount_etb,provider,reference,screenshot_url,status,admin_note,created_at,reviewed_at
         FROM subscription_payments WHERE business_id=$1 ORDER BY created_at DESC LIMIT 20`,
        [req.params.businessId],
      ),
    ]);
    return res.json({ subscription: subscription.rows[0] || null, payments: payments.rows });
  }));

  router.post('/businesses/:businessId/subscription-payments', requireAuth, requireBusinessOwner(['owner']), asyncRoute(async (req, res) => {
    const parsed = paymentSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid subscription payment details', issues: parsed.error.issues });
    const business = await req.db!.query(
      `SELECT b.status,s.tier,s.status AS subscription_status
       FROM businesses b JOIN subscriptions s ON s.business_id=b.id
       WHERE b.id=$1 FOR UPDATE OF s`,
      [req.params.businessId],
    );
    if (!business.rows[0]) return res.status(404).json({ error: 'Business subscription not found' });
    if (business.rows[0].status !== 'active') return res.status(409).json({ error: 'Business approval is required before requesting a paid plan' });
    if (business.rows[0].tier === 'PREMIUM' || business.rows[0].tier === 'PREMIUM++') {
      const active = await req.db!.query(
        `SELECT 1 FROM subscriptions WHERE business_id=$1 AND status='active' AND expires_at>now()`,
        [req.params.businessId],
      );
      if (active.rowCount) return res.status(409).json({ error: 'An active paid subscription already exists' });
    }
    const pending = await req.db!.query(
      `SELECT 1 FROM subscription_payments WHERE business_id=$1 AND status='pending' LIMIT 1`,
      [req.params.businessId],
    );
    if (pending.rowCount) return res.status(409).json({ error: 'A subscription payment is already awaiting review' });

    const inserted = await req.db!.query(
      `INSERT INTO subscription_payments
       (business_id,submitted_by,amount_etb,provider,reference,screenshot_url,requested_tier,period_months,status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,'pending')
       RETURNING id,requested_tier,period_months,amount_etb,provider,reference,status,created_at`,
      [req.params.businessId, req.user!.id, parsed.data.amountETB, parsed.data.provider,
        parsed.data.reference, parsed.data.screenshotUrl || null, parsed.data.requestedTier, parsed.data.periodMonths],
    );
    await req.db!.query(
      `INSERT INTO audit_logs(actor_user_id,business_id,action,details)
       VALUES($1,$2,'SUBSCRIPTION_PAYMENT_SUBMITTED',$3::jsonb)`,
      [req.user!.id, req.params.businessId, JSON.stringify({
        paymentId: inserted.rows[0].id, requestedTier: parsed.data.requestedTier,
        amountETB: parsed.data.amountETB, provider: parsed.data.provider,
      })],
    );
    return res.status(201).json({ payment: inserted.rows[0], message: 'Payment request submitted for manual review. Your plan has not been upgraded.' });
  }));

  router.get('/admin/subscription-payments', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
    const result = await req.db!.query(
      `SELECT p.id,p.business_id,p.requested_tier,p.period_months,p.amount_etb,p.provider,p.reference,
              p.screenshot_url,p.status,p.admin_note,p.created_at,p.reviewed_at,
              b.name AS business_name,b.slug AS business_slug,b.city,
              u.name AS submitted_by_name,u.email AS submitted_by_email
       FROM subscription_payments p
       JOIN businesses b ON b.id=p.business_id
       LEFT JOIN users u ON u.id=p.submitted_by
       WHERE p.status='pending'
       ORDER BY p.created_at ASC`,
    );
    return res.json(result.rows);
  }));

  router.patch('/admin/subscription-payments/:paymentId/review', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
    const parsed = z.object({
      decision: z.enum(['verify', 'reject']),
      verificationNote: z.string().trim().min(12).max(1000),
      independentlyVerified: z.boolean().optional(),
    }).strict().safeParse(req.body);
    if (!parsed.success || (parsed.data.decision === 'verify' && parsed.data.independentlyVerified !== true)) return res.status(400).json({ error: 'Approval requires an explicit independent-verification attestation and a review note' });

    const paymentId = z.string().uuid().safeParse(req.params.paymentId);
    if (!paymentId.success) return res.status(400).json({ error: 'Invalid payment request ID' });
    const locked = await req.db!.query(
      `SELECT id,business_id,requested_tier,period_months,amount_etb,provider,reference,status
       FROM subscription_payments WHERE id=$1 FOR UPDATE`,
      [paymentId.data],
    );
    const payment = locked.rows[0];
    if (!payment) return res.status(404).json({ error: 'Payment request not found' });
    if (payment.status !== 'pending') return res.status(409).json({ error: 'This payment request has already been reviewed' });

    if (parsed.data.decision === 'verify') {
      if (!payment.reference || !payment.provider || Number(payment.amount_etb) <= 0) {
        return res.status(409).json({ error: 'Payment record is incomplete and cannot be verified' });
      }
      const duplicate = await req.db!.query(
        `SELECT id FROM subscription_payments
         WHERE id<>$1 AND status='verified' AND lower(provider)=lower($2) AND lower(reference)=lower($3)`,
        [payment.id, payment.provider, payment.reference],
      );
      if (duplicate.rowCount) return res.status(409).json({ error: 'This provider reference has already been verified against another request' });
      const business = await req.db!.query('SELECT status FROM businesses WHERE id=$1 FOR UPDATE', [payment.business_id]);
      if (!business.rows[0] || business.rows[0].status !== 'active') {
        return res.status(409).json({ error: 'Business must be active before a paid plan can be activated' });
      }
      await req.db!.query(
        `UPDATE subscriptions
         SET tier=$2,status='active',
             expires_at=GREATEST(COALESCE(expires_at,now()),now()) + ($3::int * interval '1 month'),
             updated_at=now()
         WHERE business_id=$1`,
        [payment.business_id, payment.requested_tier, payment.period_months],
      );
    }

    const status = parsed.data.decision === 'verify' ? 'verified' : 'rejected';
    const updated = await req.db!.query(
      `UPDATE subscription_payments
       SET status=$2,reviewed_by=$3,reviewed_at=now(),admin_note=$4,
           independently_verified=$5,
           independently_verified_by=CASE WHEN $5 THEN $3 ELSE NULL END,
           independently_verified_at=CASE WHEN $5 THEN now() ELSE NULL END
       WHERE id=$1 AND status='pending'
       RETURNING id,business_id,requested_tier,amount_etb,provider,reference,status,reviewed_at,admin_note`,
      [payment.id, status, req.user!.id, parsed.data.verificationNote, parsed.data.decision === 'verify'],
    );
    if (!updated.rows[0]) return res.status(409).json({ error: 'Payment request was reviewed by another administrator' });
    await req.db!.query(
      `INSERT INTO audit_logs(actor_user_id,business_id,action,details)
       VALUES($1,$2,$3,$4::jsonb)`,
      [req.user!.id, payment.business_id,
        parsed.data.decision === 'verify' ? 'SUBSCRIPTION_PAYMENT_VERIFIED' : 'SUBSCRIPTION_PAYMENT_REJECTED',
        JSON.stringify({
          paymentId: payment.id, tier: payment.requested_tier,
          amountETB: Number(payment.amount_etb), provider: payment.provider,
          reference: payment.reference, note: parsed.data.verificationNote,
          independentlyVerified: parsed.data.decision === 'verify',
        })],
    );
    return res.json({ payment: updated.rows[0], subscriptionActivated: parsed.data.decision === 'verify' });
  }));

  return router;
}

import React, { useCallback, useEffect, useState } from 'react';

type Payment = {
  id: string; requested_tier: 'STANDARD' | 'PREMIUM' | 'PREMIUM++'; period_months: number;
  amount_etb: string | number; provider: string; reference: string; status: string;
  admin_note?: string | null; created_at: string; reviewed_at?: string | null;
};
type Subscription = { tier: string; status: string; expires_at?: string | null } | null;

export const BusinessSubscriptionPanel: React.FC<{ businessId: string }> = ({ businessId }) => {
  const [subscription, setSubscription] = useState<Subscription>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [tier, setTier] = useState<'STANDARD' | 'PREMIUM' | 'PREMIUM++'>('STANDARD');
  const [amount, setAmount] = useState('');
  const [provider, setProvider] = useState('TELEBIRR');
  const [reference, setReference] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/businesses/${encodeURIComponent(businessId)}/subscription`, { credentials: 'include' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Unable to load subscription');
      setSubscription(body.subscription);
      setPayments(body.payments || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load subscription');
    } finally { setLoading(false); }
  }, [businessId]);

  useEffect(() => { void load(); }, [load]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(''); setNotice(''); setSubmitting(true);
    try {
      const response = await fetch(`/api/businesses/${encodeURIComponent(businessId)}/subscription-payments`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestedTier: tier, amountETB: Number(amount), provider, reference: reference.trim(),
          screenshotUrl: proofUrl.trim() || undefined, periodMonths: 1,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Unable to submit payment request');
      setNotice(body.message || 'Submitted for manual review.');
      setAmount(''); setReference(''); setProofUrl('');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to submit payment request');
    } finally { setSubmitting(false); }
  };

  const pending = payments.some(payment => payment.status === 'pending');

  return (
    <section className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Account & billing</p>
        <h1 className="mt-1 text-3xl font-black text-[#08261B]">Subscription management</h1>
        <p className="mt-2 text-sm text-gray-600">All AMAL plans are paid. Select a plan and submit its payment details for independent manual verification.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Current plan</p>
          <p className="mt-2 text-2xl font-black text-[#08261B]">{subscription?.tier || 'No paid plan'}</p>
          <p className="mt-1 text-sm text-gray-600">Status: {subscription?.status || 'Loading'}</p>
          <p className="mt-1 text-xs text-gray-500">{subscription?.expires_at ? `Expires ${new Date(subscription.expires_at).toLocaleDateString()}` : subscription?.status === 'active' ? 'No expiry date recorded.' : 'A paid subscription is required for business access.'}</p>
        </article>
        <article className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Paid subscription policy</p>
          <p className="mt-2 text-xl font-black text-[#08261B]">Every plan is paid</p>
          <p className="mt-1 text-sm text-emerald-900">Standard is AMAL’s entry-level paid plan. Premium and Premium++ add higher business capabilities. Pricing is confirmed by AMAL; no price is assumed here.</p>
        </article>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

      <form onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-black text-[#08261B]">Subscribe to an AMAL plan</h2>
          <p className="mt-1 text-xs text-gray-500">Only submit after AMAL has confirmed the amount and payment instructions. Amounts are not calculated automatically in this release.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-bold text-gray-700">Plan
            <select value={tier} onChange={event => setTier(event.target.value as 'STANDARD' | 'PREMIUM' | 'PREMIUM++')} className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm">
              <option value="STANDARD">Standard — Digital Business Presence</option>
              <option value="PREMIUM">Premium — Customer Growth & Sales</option>
              <option value="PREMIUM++">Premium++ — Complete Business Operating System</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold text-gray-700">Confirmed amount (ETB)
            <input required type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} className="w-full rounded-xl border border-gray-300 p-3 text-sm" placeholder="Amount provided by AMAL" />
          </label>
          <label className="space-y-1 text-xs font-bold text-gray-700">Payment method
            <select value={provider} onChange={event => setProvider(event.target.value)} className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm">
              <option value="TELEBIRR">Telebirr</option><option value="CBE_BIRR">CBE Birr</option><option value="CBE_BANK">Commercial Bank of Ethiopia</option><option value="OTHER_BANK">Other Ethiopian bank</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-bold text-gray-700">Transaction reference
            <input required minLength={4} maxLength={255} value={reference} onChange={event => setReference(event.target.value)} className="w-full rounded-xl border border-gray-300 p-3 text-sm" placeholder="Bank / wallet reference" />
          </label>
        </div>
        <label className="block space-y-1 text-xs font-bold text-gray-700">Optional payment evidence URL (HTTPS)
          <input type="url" value={proofUrl} onChange={event => setProofUrl(event.target.value)} className="w-full rounded-xl border border-gray-300 p-3 text-sm" placeholder="https://…" />
        </label>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          Submitting a receipt or screenshot does not activate your plan. AMAL staff must independently verify the transaction with the payment provider or bank before activation.
        </div>
        <button disabled={submitting || loading || pending} className="rounded-xl bg-[#08261B] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
          {pending ? 'Payment request awaiting review' : submitting ? 'Submitting…' : 'Submit for manual verification'}
        </button>
      </form>

      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="font-black text-[#08261B]">Payment request history</h2><button type="button" onClick={() => void load()} className="text-xs font-bold text-emerald-700">Refresh</button></div>
        {loading ? <p className="py-6 text-sm text-gray-500">Loading…</p> : payments.length === 0 ? <p className="py-6 text-sm text-gray-500">No subscription payment requests yet.</p> : <div className="mt-4 divide-y divide-gray-100">
          {payments.map(payment => <article key={payment.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-bold text-[#08261B]">{payment.requested_tier} · {Number(payment.amount_etb).toLocaleString()} ETB</p><p className="text-xs text-gray-500">{payment.provider} · Ref: {payment.reference} · {new Date(payment.created_at).toLocaleString()}</p>{payment.admin_note && <p className="mt-1 text-xs text-gray-600">Review note: {payment.admin_note}</p>}</div>
            <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold uppercase ${payment.status === 'verified' ? 'bg-emerald-100 text-emerald-800' : payment.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{payment.status}</span>
          </article>)}
        </div>}
      </section>
    </section>
  );
};

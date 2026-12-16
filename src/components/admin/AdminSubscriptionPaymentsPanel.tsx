import React, { useCallback, useEffect, useState } from 'react';

type PaymentRequest = {
  id: string; business_id: string; business_name: string; business_slug: string;
  requested_tier: 'STANDARD' | 'PREMIUM' | 'PREMIUM++'; period_months: number; amount_etb: string | number;
  provider: string; reference: string; screenshot_url?: string | null; created_at: string;
  submitted_by_name?: string; submitted_by_email?: string;
};

export const AdminSubscriptionPaymentsPanel: React.FC = () => {
  const [items, setItems] = useState<PaymentRequest[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/admin/subscription-payments', { credentials: 'include' });
      const body = await response.json().catch(() => []);
      if (!response.ok) throw new Error(body.error || 'Unable to load payment review queue');
      setItems(body);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load payment review queue'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const review = async (id: string, decision: 'verify' | 'reject') => {
    const verificationNote = (notes[id] || '').trim();
    if (verificationNote.length < 12) { setError('Enter a meaningful verification/rejection note (at least 12 characters) before reviewing.'); return; }
    if (decision === 'verify' && !window.confirm('Confirm that you independently checked this transaction with the payment provider or bank. A screenshot alone is not sufficient.')) return;
    setBusy(id); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/admin/subscription-payments/${encodeURIComponent(id)}/review`, {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, verificationNote, ...(decision === 'verify' ? { independentlyVerified: true } : {}) }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Unable to review payment');
      setNotice(decision === 'verify' ? 'Payment verified and paid plan activated.' : 'Payment request rejected.');
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to review payment'); }
    finally { setBusy(''); }
  };

  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-black text-[#08261B]">Manual payment verification queue</h2><p className="mt-1 text-sm text-gray-600">Verify each transfer independently before activating a paid plan.</p></div><button type="button" onClick={() => void load()} className="rounded-xl border border-gray-300 px-4 py-2 text-xs font-bold">Refresh queue</button></div>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {loading ? <p className="rounded-xl bg-white p-8 text-center text-sm text-gray-500">Loading payment requests…</p> : items.length === 0 ? <p className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">No pending paid-plan requests.</p> : <div className="space-y-4">
      {items.map(item => <article key={item.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">{item.requested_tier} · {item.period_months} month(s)</p><h3 className="mt-1 text-lg font-black text-[#08261B]">{item.business_name}</h3><p className="text-xs text-gray-500">{item.business_slug} · {item.submitted_by_name || 'Business owner'} ({item.submitted_by_email || 'No email'})</p></div>
          <p className="text-xl font-black text-[#08261B]">{Number(item.amount_etb).toLocaleString()} ETB</p>
        </div>
        <div className="grid gap-2 rounded-xl bg-gray-50 p-4 text-sm sm:grid-cols-2">
          <p><span className="font-bold">Method:</span> {item.provider}</p><p><span className="font-bold">Reference:</span> {item.reference}</p>
          <p className="text-xs text-gray-500 sm:col-span-2">Submitted {new Date(item.created_at).toLocaleString()}</p>
          {item.screenshot_url && <p className="sm:col-span-2"><a href={item.screenshot_url} target="_blank" rel="noreferrer" className="font-bold text-emerald-700 underline">Open submitted evidence</a> <span className="text-xs text-amber-700">· Evidence is not proof of settlement</span></p>}
        </div>
        <label className="block space-y-1 text-xs font-bold text-gray-700">Independent verification note
          <textarea value={notes[item.id] || ''} onChange={event => setNotes(current => ({ ...current, [item.id]: event.target.value }))} minLength={12} maxLength={1000} rows={2} className="w-full rounded-xl border border-gray-300 p-3 text-sm font-normal" placeholder="Record the bank/provider confirmation and how the reference and amount were matched…" />
        </label>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">Do not verify from a screenshot alone. Confirm the transaction directly against the provider/bank record, amount, reference, and recipient account.</div>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={busy === item.id} onClick={() => void review(item.id, 'verify')} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busy === item.id ? 'Processing…' : 'Verify & activate plan'}</button><button type="button" disabled={busy === item.id} onClick={() => void review(item.id, 'reject')} className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 disabled:opacity-50">Reject request</button></div>
      </article>)}
    </div>}
  </section>;
};

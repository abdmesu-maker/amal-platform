import React, { useMemo, useState } from 'react';
import type { MenuItem } from '../../types';

type Props = { businessSlug: string; products: MenuItem[]; language: 'en' | 'am' | 'om' };

type CheckoutResult = { id: string; orderNumber: string; status: string; totalETB: number; trackingToken: string; paymentInstruction: string };

const copy = {
  en: { title: 'Order from this business', subtitle: 'Choose available items and send your order directly to the business.', start: 'Start order', add: 'Add', remove: 'Remove', name: 'Your name', phone: 'Phone number', type: 'Order type', pickup: 'Pickup', dine: 'Dine in', table: 'Table number', notes: 'Notes for the business (optional)', place: 'Place order', sending: 'Sending order…', total: 'Order total', empty: 'Add at least one available item.', success: 'Your order was sent', refresh: 'Refresh order status', payment: 'Payment is made directly to the business. AMAL does not collect or hold customer payments.', pending: 'Waiting for the business', accepted: 'Accepted', rejected: 'Rejected', preparing: 'Being prepared', ready: 'Ready', completed: 'Completed', cancelled: 'Cancelled' },
  am: { title: 'ከዚህ ንግድ ይዘዙ', subtitle: 'የሚፈልጉትን ይምረጡና ትዕዛዝዎን በቀጥታ ወደ ንግዱ ይላኩ።', start: 'ትዕዛዝ ጀምር', add: 'ጨምር', remove: 'ቀንስ', name: 'ስምዎ', phone: 'ስልክ ቁጥር', type: 'የትዕዛዝ አይነት', pickup: 'ይውሰዱ', dine: 'በቦታው ይመገቡ', table: 'የጠረጴዛ ቁጥር', notes: 'ማስታወሻ (አማራጭ)', place: 'ትዕዛዝ ላክ', sending: 'ትዕዛዝ በመላክ ላይ…', total: 'ጠቅላላ', empty: 'ቢያንስ አንድ የሚገኝ ምርት ይጨምሩ።', success: 'ትዕዛዝዎ ተልኳል', refresh: 'የትዕዛዝ ሁኔታ አድስ', payment: 'ክፍያውን በቀጥታ ለንግዱ ይፈጽሙ። AMAL ክፍያ አይሰበስብም።', pending: 'የንግዱን ምላሽ በመጠበቅ ላይ', accepted: 'ተቀባይነት አግኝቷል', rejected: 'ውድቅ ተደርጓል', preparing: 'በዝግጅት ላይ', ready: 'ዝግጁ ነው', completed: 'ተጠናቋል', cancelled: 'ተሰርዟል' },
  om: { title: 'Daldala kana irraa ajajaa', subtitle: 'Meeshaalee filadhaa, ajaja keessan kallattiin daldalaaf ergaa.', start: 'Ajaja jalqabi', add: 'Dabaluu', remove: 'Hir’isuu', name: 'Maqaa keessan', phone: 'Lakkoofsa bilbilaa', type: 'Gosa ajajaa', pickup: 'Fudhachuu', dine: 'Bakka nyaachuu', table: 'Lakkoofsa minjaalaa', notes: 'Yaada dabalataa (filannoo)', place: 'Ajaja ergi', sending: 'Ajaja ergaa jira…', total: 'Waliigala', empty: 'Meeshaa argamu tokko yoo xiqqaate dabalaa.', success: 'Ajajni keessan ergameera', refresh: 'Haala ajajaa haaromsi', payment: 'Kaffaltii kallattiin daldalaaf kaffalaa. AMAL kaffaltii hin qabatu.', pending: 'Deebii daldalaa eegaa jira', accepted: 'Fudhatameera', rejected: 'Didameera', preparing: 'Qophaa’aa jira', ready: 'Qophaa’eera', completed: 'Xumurameera', cancelled: 'Haqameera' }
};

export const CustomerOrderPanel: React.FC<Props> = ({ businessSlug, products, language }) => {
  const t = copy[language];
  const [open, setOpen] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<'pickup' | 'dine_in'>('pickup');
  const [tableNumber, setTableNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [trackedStatus, setTrackedStatus] = useState('');
  const [trackingBusy, setTrackingBusy] = useState(false);

  const available = products.filter(product => product.isAvailable);
  const selected = useMemo(() => available.filter(product => (quantities[product.id] || 0) > 0), [available, quantities]);
  const total = selected.reduce((sum, product) => sum + Number(product.promotionalPriceETB ?? product.priceETB) * quantities[product.id], 0);
  const changeQuantity = (id: string, delta: number) => setQuantities(current => {
    const next = Math.max(0, Math.min(50, (current[id] || 0) + delta));
    return { ...current, [id]: next };
  });

  const placeOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!selected.length) { setError(t.empty); return; }
    setSubmitting(true);
    try {
      const response = await fetch(`/api/public/menus/${encodeURIComponent(businessSlug)}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName, customerPhone, orderType,
          tableNumber: orderType === 'dine_in' ? tableNumber : undefined,
          notes,
          items: selected.map(product => ({ productId: product.id, quantity: quantities[product.id] })),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to submit order');
      setResult(payload as CheckoutResult);
      setTrackedStatus(payload.status);
      setQuantities({});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to submit order');
    } finally {
      setSubmitting(false);
    }
  };

  const refreshStatus = async () => {
    if (!result) return;
    setTrackingBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/public/orders/${encodeURIComponent(result.id)}/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingToken: result.trackingToken }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to retrieve order status');
      setTrackedStatus(payload.status);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to retrieve order status');
    } finally {
      setTrackingBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-emerald-200 bg-white p-5 sm:p-7 shadow-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#08261B]">{t.title}</h2>
          <p className="mt-1 text-sm text-gray-600">{t.subtitle}</p>
        </div>
        {!result && <button type="button" onClick={() => setOpen(value => !value)} className="rounded-xl bg-[#15803D] px-5 py-3 text-sm font-bold text-white">{open ? 'Close' : t.start}</button>}
      </div>

      {result && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
          <p className="font-black text-[#08261B]">{t.success}: {result.orderNumber}</p>
          <p className="text-sm font-bold text-emerald-800">{t[trackedStatus as keyof typeof t] || trackedStatus || t.pending}</p>
          <p className="text-sm text-gray-700">{t.payment}</p>
          <button type="button" onClick={refreshStatus} disabled={trackingBusy} className="rounded-xl bg-[#08261B] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{trackingBusy ? '…' : t.refresh}</button>
        </div>
      )}

      {open && !result && (
        <form onSubmit={placeOrder} className="space-y-5">
          <div className="divide-y divide-gray-100 rounded-2xl border border-gray-200">
            {available.map(product => {
              const quantity = quantities[product.id] || 0;
              const price = Number(product.promotionalPriceETB ?? product.priceETB);
              return (
                <div key={product.id} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#08261B]">{product.name[language] || product.name.en}</p>
                    <p className="text-xs text-emerald-700 font-bold">{price.toFixed(2)} ETB</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" aria-label={t.remove} onClick={() => changeQuantity(product.id, -1)} className="h-9 w-9 rounded-lg border border-gray-300 font-black">−</button>
                    <span className="w-5 text-center text-sm font-bold tabular-nums">{quantity}</span>
                    <button type="button" aria-label={t.add} onClick={() => changeQuantity(product.id, 1)} className="h-9 w-9 rounded-lg bg-[#08261B] text-white font-black">+</button>
                  </div>
                </div>
              );
            })}
            {!available.length && <p className="p-4 text-sm text-gray-500">{t.empty}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-sm font-semibold text-gray-700">{t.name}<input required minLength={2} maxLength={120} value={customerName} onChange={event => setCustomerName(event.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-base" /></label>
            <label className="space-y-1 text-sm font-semibold text-gray-700">{t.phone}<input required minLength={7} maxLength={32} type="tel" value={customerPhone} onChange={event => setCustomerPhone(event.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-base" /></label>
            <label className="space-y-1 text-sm font-semibold text-gray-700">{t.type}<select value={orderType} onChange={event => setOrderType(event.target.value as 'pickup' | 'dine_in')} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-base"><option value="pickup">{t.pickup}</option><option value="dine_in">{t.dine}</option></select></label>
            {orderType === 'dine_in' && <label className="space-y-1 text-sm font-semibold text-gray-700">{t.table}<input required maxLength={32} value={tableNumber} onChange={event => setTableNumber(event.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-base" /></label>}
          </div>
          <label className="block space-y-1 text-sm font-semibold text-gray-700">{t.notes}<textarea maxLength={500} value={notes} onChange={event => setNotes(event.target.value)} rows={2} className="w-full rounded-xl border border-gray-300 px-3 py-3 text-base" /></label>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
            <p className="font-black text-lg text-[#08261B]">{t.total}: {total.toFixed(2)} ETB</p>
            <button disabled={submitting || !selected.length} className="rounded-xl bg-[#15803D] px-6 py-3 font-bold text-white disabled:opacity-50">{submitting ? t.sending : t.place}</button>
          </div>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <p className="text-xs text-gray-500">{t.payment}</p>
        </form>
      )}
      {error && (!open || result) && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </section>
  );
};

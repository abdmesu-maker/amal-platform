import React, { useCallback, useEffect, useMemo, useState } from 'react';

type Report = {
  periodDays: number;
  currency: 'ETB';
  summary: {
    totalOrders: number; completedOrders: number; pendingOrders: number;
    cancelledOrders: number; completedSalesETB: number; averageCompletedOrderETB: number; menuViews: number; qrScans: number;
  };
  daily: Array<{ date: string; orders: number; completedSalesETB: number }>;
  topItems: Array<{ name: string; quantitySold: number; salesETB: number }>;
  definitions: { completedSales: string; timezone: string };
};

const money = (value: number) => new Intl.NumberFormat('en-ET', {
  style: 'currency', currency: 'ETB', maximumFractionDigits: 2,
}).format(value);

export const BusinessReportsPanel: React.FC<{ businessId: string }> = ({ businessId }) => {
  const [days, setDays] = useState<7 | 30 | 90>(7);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/businesses/${encodeURIComponent(businessId)}/reports?days=${days}`, { credentials: 'include' });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to load business reports');
      setReport(payload as Report);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load business reports');
    } finally {
      setLoading(false);
    }
  }, [businessId, days]);

  useEffect(() => { void loadReport(); }, [loadReport]);

  const maxSales = useMemo(() => Math.max(1, ...(report?.daily.map(item => item.completedSalesETB) || [])), [report]);
  const cards = report ? [
    { label: 'Total orders', value: report.summary.totalOrders.toLocaleString(), note: 'Orders received in this period' },
    { label: 'Completed orders', value: report.summary.completedOrders.toLocaleString(), note: 'Orders marked completed' },
    { label: 'Completed order value', value: money(report.summary.completedSalesETB), note: 'Completed orders only' },
    { label: 'Average completed order', value: money(report.summary.averageCompletedOrderETB), note: 'Average value per completed order' },
    { label: 'Menu views', value: report.summary.menuViews.toLocaleString(), note: 'Recorded public menu visits' },
    { label: 'QR scans', value: report.summary.qrScans.toLocaleString(), note: 'Visits from AMAL QR codes' },
  ] : [];

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Business intelligence</p>
          <h1 className="mt-1 text-3xl font-black text-[#08261B]">Reports & performance</h1>
          <p className="mt-2 text-sm text-gray-600">Understand menu engagement, QR visits, order activity and completed order value for your business.</p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="report-period" className="text-xs font-bold text-gray-500">Period</label>
          <select id="report-period" value={days} onChange={event => setDays(Number(event.target.value) as 7 | 30 | 90)} className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-bold text-[#08261B]">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button type="button" onClick={() => void loadReport()} disabled={loading} className="rounded-xl bg-[#08261B] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Refresh</button>
        </div>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading && !report ? <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">Preparing your business report…</div> : report && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(card => (
              <article key={card.label} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{card.label}</p>
                <p className="mt-3 break-words text-2xl font-black tracking-tight text-[#08261B]">{card.value}</p>
                <p className="mt-2 text-xs text-gray-500">{card.note}</p>
              </article>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
            <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-3">
              <div className="flex items-center justify-between gap-3">
                <div><h2 className="font-black text-[#08261B]">Daily completed order value</h2><p className="mt-1 text-xs text-gray-500">Business local time · Africa/Addis_Ababa</p></div>
                <span className="text-xs font-bold text-emerald-700">ETB</span>
              </div>
              <div className="mt-6 space-y-3">
                {report.daily.map(item => (
                  <div key={item.date} className="grid grid-cols-[76px_1fr_auto] items-center gap-3">
                    <span className="text-xs font-semibold text-gray-500">{new Date(item.date + 'T12:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${(item.completedSalesETB / maxSales) * 100}%` }} /></div>
                    <span className="min-w-[76px] text-right text-xs font-bold tabular-nums text-[#08261B]">{item.completedSalesETB.toLocaleString('en-ET', { maximumFractionDigits: 0 })}</span>
                  </div>
                ))}
              </div>
              {report.daily.every(item => item.orders === 0) && <p className="mt-5 rounded-xl bg-gray-50 p-4 text-center text-sm text-gray-500">No orders were recorded in this period yet.</p>}
            </article>

            <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-2">
              <h2 className="font-black text-[#08261B]">Top-selling menu items</h2>
              <p className="mt-1 text-xs text-gray-500">Ranked by quantity in completed orders</p>
              {report.topItems.length ? <div className="mt-5 divide-y divide-gray-100">
                {report.topItems.map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-xs font-black text-emerald-800">{index + 1}</span><div className="min-w-0"><p className="truncate text-sm font-bold text-[#08261B]">{item.name}</p><p className="text-xs text-gray-500">{item.quantitySold} sold</p></div></div>
                    <span className="shrink-0 text-sm font-bold text-[#08261B]">{money(item.salesETB)}</span>
                  </div>
                ))}
              </div> : <p className="mt-5 rounded-xl bg-gray-50 p-4 text-center text-sm text-gray-500">Top-selling items will appear after orders are completed.</p>}
            </article>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs leading-5 text-amber-900"><strong>Reporting note:</strong> {report.definitions.completedSales} These figures are operational reports, not bank reconciliation, payment confirmation, or audited financial statements.</p>
          </div>
        </>
      )}
    </section>
  );
};

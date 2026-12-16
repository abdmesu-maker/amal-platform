import React, { useCallback, useEffect, useState } from 'react';

type OrderItem = { id: string; productName: Record<string,string>; unitPriceETB: string | number; quantity: number; lineTotalETB: string | number; notes?: string | null };
type Order = {
  id: string; orderNumber: string; customer_name: string; customer_phone: string;
  order_type: 'pickup' | 'dine_in'; table_number?: string | null; customer_notes?: string | null;
  status: 'pending' | 'accepted' | 'rejected' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  total_etb: string | number; totalETB?: number; created_at: string; updated_at: string; items: OrderItem[];
};

const nextActions: Record<Order['status'], Array<{ status: string; label: string }>> = {
  pending: [{ status: 'accepted', label: 'Accept order' }, { status: 'rejected', label: 'Reject' }],
  accepted: [{ status: 'preparing', label: 'Start preparation' }, { status: 'cancelled', label: 'Cancel' }],
  preparing: [{ status: 'ready', label: 'Mark ready' }, { status: 'cancelled', label: 'Cancel' }],
  ready: [{ status: 'completed', label: 'Complete order' }],
  completed: [], rejected: [], cancelled: [],
};

export const BusinessOrdersPanel: React.FC<{ businessId: string }> = ({ businessId }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = filter === 'all' ? '' : `?status=${encodeURIComponent(filter)}`;
      const response = await fetch(`/api/businesses/${encodeURIComponent(businessId)}/orders${query}`, { credentials: 'include' });
      const payload = await response.json().catch(() => []);
      if (!response.ok) throw new Error(payload.error || 'Unable to load orders');
      setOrders(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load orders');
    } finally {
      setLoading(false);
    }
  }, [businessId, filter]);

  useEffect(() => {
    void loadOrders();
    const refresh = window.setInterval(() => { void loadOrders(); }, 30000);
    return () => window.clearInterval(refresh);
  }, [loadOrders]);

  const updateStatus = async (orderId: string, status: string) => {
    setBusyId(orderId);
    setError('');
    try {
      const response = await fetch(`/api/businesses/${encodeURIComponent(businessId)}/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Unable to update order');
      await loadOrders();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update order');
    } finally {
      setBusyId('');
    }
  };

  const pendingCount = orders.filter(order => order.status === 'pending').length;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-[#08261B]">Customer Orders</h2>
          <p className="mt-1 text-sm text-gray-600">Receive orders and move them through preparation to completion.</p>
        </div>
        <button onClick={() => void loadOrders()} className="rounded-xl bg-[#08261B] px-4 py-2.5 text-sm font-bold text-white">Refresh orders</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {['all','pending','accepted','preparing','ready','completed','rejected','cancelled'].map(status => (
          <button key={status} onClick={() => setFilter(status)} className={`rounded-full px-3 py-2 text-xs font-bold capitalize ${filter === status ? 'bg-[#15803D] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>{status}</button>
        ))}
        <span className="text-xs font-bold text-amber-700">{pendingCount} pending in this view</span>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500">Loading orders…</p> : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <h3 className="font-bold text-[#08261B]">No orders yet</h3>
          <p className="mt-1 text-sm text-gray-500">Customer orders submitted from your public menu will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {orders.map(order => (
            <article key={order.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-[#08261B]">{order.orderNumber}</h3>
                  <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleString()}</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold capitalize text-emerald-800">{order.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-xs text-gray-500">Customer</p><p className="font-bold">{order.customer_name}</p><p className="text-gray-600">{order.customer_phone}</p></div>
                <div><p className="text-xs text-gray-500">Service</p><p className="font-bold">{order.order_type === 'dine_in' ? `Dine in · Table ${order.table_number || '—'}` : 'Pickup'}</p><p className="font-black text-emerald-700">{Number(order.totalETB ?? order.total_etb).toFixed(2)} ETB</p></div>
              </div>
              <div className="border-t border-gray-100 pt-3 space-y-2">
                {(order.items || []).map((item, index) => (
                  <div key={item.id || index} className="flex justify-between gap-3 text-sm">
                    <span>{item.quantity} × {(item.productName?.en || Object.values(item.productName || {})[0] || 'Menu item')}{item.notes ? ` — ${item.notes}` : ''}</span>
                    <span className="font-bold whitespace-nowrap">{Number(item.lineTotalETB).toFixed(2)} ETB</span>
                  </div>
                ))}
                {order.customer_notes && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">Customer note: {order.customer_notes}</p>}
              </div>
              {nextActions[order.status]?.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                  {nextActions[order.status].map(action => (
                    <button key={action.status} disabled={busyId === order.id} onClick={() => void updateStatus(order.id, action.status)} className={`rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50 ${action.status === 'rejected' || action.status === 'cancelled' ? 'bg-red-50 text-red-700' : 'bg-[#15803D] text-white'}`}>{busyId === order.id ? 'Updating…' : action.label}</button>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

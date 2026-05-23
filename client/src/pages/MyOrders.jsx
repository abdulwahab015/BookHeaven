import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const money = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return '$0.00';
  return `$${v.toFixed(2)}`;
};

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/orders');
        if (!alive) return;
        setOrders(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        if (!alive) return;
        setError(e.response?.data?.message || 'Failed to load orders.');
      } finally {
        if (alive) setLoading(false);
      }
    };
    run();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-serif font-bold text-blue-950">My Orders</h1>
            <p className="mt-2 text-slate-600">Your completed purchases.</p>
          </div>
          <Link to="/shop" className="text-sm font-medium text-accent hover:underline">
            Shop →
          </Link>
        </div>

        <div className="mt-8">
          {loading && (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl border border-sky-100 bg-white animate-pulse" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
              {error}
            </div>
          )}

          {!loading && !error && orders.length === 0 && (
            <div className="rounded-2xl border border-sky-100 bg-white px-6 py-10 text-center text-slate-600">
              No orders yet.
            </div>
          )}

          {!loading && !error && orders.length > 0 && (
            <div className="space-y-4">
              {orders.map((o) => (
                <div key={o.order_id} className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-sm text-slate-500">Order</div>
                      <div className="text-lg font-bold text-blue-950">#{o.order_id}</div>
                      <div className="mt-1 text-sm text-slate-600">
                        {o.ordered_at ? new Date(o.ordered_at).toLocaleString() : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-slate-500">Total</div>
                      <div className="text-lg font-bold text-blue-950">{money(o.total_amount)}</div>
                      <div className="mt-1 text-xs font-semibold px-2.5 py-1 rounded-full border border-sky-100 bg-sky-50 text-slate-700 inline-block">
                        {o.status || '—'}
                      </div>
                      {o.discount_used && (
                        <div className="mt-2 text-xs text-emerald-700">
                          Discount: <span className="font-semibold">{o.discount_used}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


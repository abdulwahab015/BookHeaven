import { useContext, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Tag, Minus, Plus } from 'lucide-react';
import { CartContext } from '../context/CartContext.js';

const money = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return '$0.00';
  return `$${v.toFixed(2)}`;
};

export default function Cart() {
  const navigate = useNavigate();
  const cart = useContext(CartContext);

  const [busyBookId, setBusyBookId] = useState(null);

  const subtotal = cart?.totals?.subtotal ?? 0;
  const discountedTotal = cart?.discountedTotal ?? subtotal;

  const itemCount = useMemo(
    () => (cart?.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 0), 0),
    [cart?.items],
  );

  if (!cart) {
    return (
      <div className="px-6 py-10">
        <div className="max-w-5xl mx-auto rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
          CartContext is not available.
        </div>
      </div>
    );
  }

  const handleRemove = async (bookId) => {
    setBusyBookId(bookId);
    try {
      await cart.removeItem(bookId);
    } finally {
      setBusyBookId(null);
    }
  };

  const handleValidate = () => {
    void cart.applyDiscount();
  };

  const handleCheckout = () => {
    if (!cart.items.length) return;
    navigate('/checkout');
  };

  const bumpQty = async (it, delta) => {
    const cur = Number(it.quantity) || 0;
    const max = Number(it.stock);
    const next = cur + delta;
    if (next < 1) return;
    if (Number.isFinite(max) && next > max) return;
    setBusyBookId(it.book_id);
    try {
      await cart.setLineQuantity(it.book_id, next);
    } finally {
      setBusyBookId(null);
    }
  };

  return (
    <div className="px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-serif font-bold text-blue-950">Your Cart</h1>
            <p className="mt-2 text-slate-600">
              {itemCount ? `${itemCount} item${itemCount === 1 ? '' : 's'} in your cart.` : 'Your cart is empty.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/shop" className="text-sm font-medium text-accent hover:underline">
              Continue shopping →
            </Link>
            <button
              type="button"
              onClick={() => cart.refreshCart()}
              className="text-sm font-semibold rounded-full border border-sky-100 bg-white px-4 py-2 hover:bg-sky-50 transition"
              disabled={cart.loading}
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {cart.loading && (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-24 rounded-2xl border border-sky-100 bg-white animate-pulse" />
                ))}
              </div>
            )}

            {!cart.loading && cart.error && (
              <div className="rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
                {cart.error}
              </div>
            )}

            {!cart.loading && !cart.error && cart.items.length === 0 && (
              <div className="rounded-2xl border border-sky-100 bg-white px-6 py-10 text-center text-slate-600">
                No items yet. <button className="text-accent font-medium hover:underline" onClick={() => navigate('/shop')}>Browse books</button>.
              </div>
            )}

            {!cart.loading && !cart.error && cart.items.length > 0 && (
              <div className="space-y-4">
                {cart.items.map((it) => (
                  <div
                    key={it.cart_id ?? it.book_id}
                    className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0">
                        <Link
                          to={`/books/${it.book_id}`}
                          className="block text-lg font-semibold text-blue-950 hover:underline truncate"
                        >
                          {it.title}
                        </Link>
                      <div className="mt-1 text-sm text-slate-600">
                          Price: <span className="font-medium text-slate-800">{money(it.price)}</span>
                          <span className="text-slate-400"> • </span>
                          In stock: <span className="font-medium text-slate-800">{it.stock ?? '—'}</span>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                            Quantity
                          </span>
                          <div className="flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50/80 p-1">
                            <button
                              type="button"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40"
                              disabled={busyBookId === it.book_id || Number(it.quantity) <= 1}
                              onClick={() => bumpQty(it, -1)}
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="min-w-[2rem] text-center text-sm font-semibold text-blue-950">
                              {it.quantity}
                            </span>
                            <button
                              type="button"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40"
                              disabled={
                                busyBookId === it.book_id ||
                                (Number(it.stock) > 0 && Number(it.quantity) >= Number(it.stock))
                              }
                              onClick={() => bumpQty(it, 1)}
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-xs text-slate-500">Subtotal</div>
                          <div className="text-base font-semibold text-blue-950">
                            {money(it.subtotal ?? (Number(it.price) || 0) * (Number(it.quantity) || 0))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemove(it.book_id)}
                          className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 text-rose-700 px-4 py-2 hover:bg-rose-100 transition disabled:opacity-60"
                          disabled={busyBookId === it.book_id}
                          title="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm sticky top-24">
              <h2 className="text-lg font-semibold text-blue-950">Summary</h2>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between text-slate-700">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900">{money(subtotal)}</span>
                </div>

                {cart.discountResult?.valid && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="font-semibold">
                      {cart.discountResult.type === 'percent'
                        ? `-${cart.discountResult.value}%`
                        : `-${money(cart.discountResult.value)}`}
                    </span>
                  </div>
                )}

                <div className="border-t border-sky-100 pt-3 flex items-center justify-between">
                  <span className="text-slate-700">Total</span>
                  <span className="text-xl font-bold text-blue-950">{money(discountedTotal)}</span>
                </div>
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">Discount Code</label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      value={cart.discountCode}
                      onChange={(e) => cart.setDiscountCode(e.target.value)}
                      placeholder="e.g. SAVE10"
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleValidate}
                    className="shrink-0 rounded-lg bg-slate-900 text-white px-4 py-2 font-semibold hover:bg-slate-800 transition"
                    disabled={!cart.discountCode.trim()}
                  >
                    Validate
                  </button>
                </div>
                {cart.discountResult?.message && (
                  <div
                    className={[
                      'mt-3 text-sm rounded-lg px-3 py-2 border',
                      cart.discountResult.valid
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                        : 'bg-rose-50 text-rose-700 border-rose-100',
                    ].join(' ')}
                  >
                    {cart.discountResult.message}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="mt-6 w-full rounded-lg bg-accent text-white py-3 font-semibold hover:bg-sky-700 transition disabled:opacity-60"
                disabled={cart.items.length === 0}
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


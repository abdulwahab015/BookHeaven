import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tag } from 'lucide-react';
import api from '../api';
import { CartContext } from '../context/CartContext.js';

const money = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return '$0.00';
  return `$${v.toFixed(2)}`;
};

export default function Checkout() {
  const navigate = useNavigate();
  const cart = useContext(CartContext);

  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState('');
  const [balance, setBalance] = useState(0);

  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState('');

  const total = cart?.discountedTotal ?? 0;
  const discountCode = cart?.discountResult?.valid ? cart?.discountCode?.trim() : '';

  const loadWallet = async () => {
    setWalletLoading(true);
    setWalletError('');
    try {
      const res = await api.get('/wallet');
      setBalance(res.data?.balance ?? res.data?.current_balance ?? 0);
    } catch (e) {
      setWalletError(e.response?.data?.message || 'Failed to load wallet.');
    } finally {
      setWalletLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    const run = async () => {
      if (!alive) return;
      await loadWallet();
    };
    run();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (cart?.loading) return;
    if (!cart?.items?.length) {
      navigate('/cart', { replace: true });
    }
  }, [cart?.loading, cart?.items?.length, navigate]);

  const canPay = useMemo(() => {
    if (!cart?.items?.length) return false;
    if (walletLoading || walletError) return false;
    const t = Number(total);
    if (!Number.isFinite(t) || t < 0) return false;
    if (t === 0) return true;
    return balance >= t;
  }, [cart?.items?.length, walletError, walletLoading, total, balance]);

  const handlePay = async () => {
    setPayError('');
    setPayBusy(true);
    try {
      const payload = discountCode ? { discount_code: discountCode } : {};
      await api.post('/orders', payload);
      await cart?.refreshCart?.();
      await loadWallet();
      navigate('/orders');
    } catch (e) {
      setPayError(e.response?.data?.message || 'Payment failed.');
    } finally {
      setPayBusy(false);
    }
  };

  if (!cart) {
    return (
      <div className="px-6 py-10">
        <div className="max-w-5xl mx-auto rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
          CartContext is not available.
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <Link to="/cart" className="text-sm font-medium text-accent hover:underline">
            ← Back to Cart
          </Link>
          <Link to="/wallet" className="text-sm font-medium text-accent hover:underline">
            Manage Wallet →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
              <h1 className="text-3xl font-serif font-bold text-blue-950">Checkout</h1>
              <p className="mt-2 text-slate-600">Review totals, apply a discount, and pay from your wallet.</p>

              {(cart.error || walletError || payError) && (
                <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
                  {payError || walletError || cart.error}
                </div>
              )}

              <div className="mt-6 rounded-xl border border-sky-100 bg-sky-50 px-5 py-4">
                <div className="flex items-center justify-between text-sm text-slate-700">
                  <span>Cart subtotal</span>
                  <span className="font-semibold text-slate-900">{money(cart?.totals?.subtotal ?? 0)}</span>
                </div>
                {cart.discountResult?.valid && (
                  <div className="mt-2 flex items-center justify-between text-sm text-emerald-700">
                    <span>Discount ({discountCode || 'applied'})</span>
                    <span className="font-semibold">
                      {cart.discountResult.type === 'percent'
                        ? `-${cart.discountResult.value}%`
                        : `-${money(cart.discountResult.value)}`}
                    </span>
                  </div>
                )}
                <div className="mt-3 pt-3 border-t border-sky-100 flex items-center justify-between">
                  <span className="text-slate-700 font-medium">Final total</span>
                  <span className="text-2xl font-bold text-blue-950">{money(total)}</span>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-sky-100 bg-white px-5 py-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">Discount code</label>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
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
                    onClick={() => void cart.applyDiscount()}
                    className="shrink-0 rounded-lg bg-slate-900 text-white px-4 py-2 font-semibold hover:bg-slate-800 transition disabled:opacity-50"
                    disabled={!cart.discountCode.trim()}
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => cart.clearDiscount()}
                    className="text-sm font-medium text-slate-600 hover:text-slate-900"
                  >
                    Clear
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

              <div className="mt-6 rounded-xl border border-sky-100 bg-white px-5 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-slate-600">Wallet balance</div>
                    <div className="mt-1 text-xl font-bold text-blue-950">
                      {walletLoading ? 'Loading…' : money(balance)}
                    </div>
                  </div>
                  {!walletLoading && (
                    <div
                      className={[
                        'text-xs font-semibold px-2.5 py-1 rounded-full border',
                        Number(total) === 0 || balance >= total
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-rose-50 text-rose-700 border-rose-100',
                      ].join(' ')}
                    >
                      {Number(total) === 0 || balance >= total ? 'Ready to pay' : 'Insufficient funds'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm sticky top-24">
              <h2 className="text-lg font-semibold text-blue-950">Payment</h2>

              <button
                type="button"
                onClick={handlePay}
                className="mt-6 w-full rounded-lg bg-accent text-white py-3 font-semibold hover:bg-sky-700 transition disabled:opacity-60"
                disabled={!canPay || payBusy}
              >
                {payBusy ? 'Processing…' : 'Pay with Wallet'}
              </button>

              {!walletLoading && Number(total) > 0 && balance < total && (
                <div className="mt-3 text-sm rounded-lg px-3 py-2 border border-rose-100 bg-rose-50 text-rose-700">
                  Your wallet balance is too low. Add funds before paying.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

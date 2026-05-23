import { useEffect, useState } from 'react';
import api from '../api';

const money = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return '$0.00';
  return `$${v.toFixed(2)}`;
};

export default function Wallet() {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [amount, setAmount] = useState('');
  const [topupBusy, setTopupBusy] = useState(false);
  const [topupMsg, setTopupMsg] = useState('');

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/wallet');
      setBalance(res.data?.balance ?? res.data?.current_balance ?? 0);
      setTransactions(Array.isArray(res.data?.transactions) ? res.data.transactions : []);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load wallet.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      refresh();
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const handleTopup = async (e) => {
    e.preventDefault();
    setTopupMsg('');
    setError('');
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) {
      setTopupMsg('Enter a valid amount.');
      return;
    }

    setTopupBusy(true);
    try {
      await api.post('/wallet/topup', { amount: n });
      setTopupMsg('Funds added successfully.');
      setAmount('');
      await refresh();
    } catch (e2) {
      setError(e2.response?.data?.message || 'Top up failed.');
    } finally {
      setTopupBusy(false);
    }
  };

  return (
    <div className="px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-serif font-bold text-blue-950">Wallet</h1>
            <p className="mt-2 text-slate-600">Manage your balance and payments.</p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="text-sm font-semibold rounded-full border border-sky-100 bg-white px-4 py-2 hover:bg-sky-50 transition"
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
              <div className="text-sm text-slate-600">Current Balance</div>
              <div className="mt-2 text-3xl font-bold text-blue-950">{money(balance)}</div>

              <form onSubmit={handleTopup} className="mt-6 space-y-3">
                <label className="block text-sm font-medium text-slate-700">Add Funds</label>
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 25"
                  inputMode="decimal"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-accent text-white py-3 font-semibold hover:bg-sky-700 transition disabled:opacity-60"
                  disabled={topupBusy}
                >
                  {topupBusy ? 'Adding…' : 'Add Funds'}
                </button>
                {topupMsg && (
                  <div className="text-sm rounded-lg px-3 py-2 border border-emerald-100 bg-emerald-50 text-emerald-700">
                    {topupMsg}
                  </div>
                )}
              </form>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
                {error}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-blue-950">Recent Transactions</h2>

              {loading && <div className="mt-4 text-slate-600">Loading…</div>}

              {!loading && transactions.length === 0 && (
                <div className="mt-4 text-slate-600">No transactions yet.</div>
              )}

              {!loading && transactions.length > 0 && (
                <div className="mt-4 divide-y divide-sky-100">
                  {transactions.map((t) => (
                    <div key={t.txn_id ?? `${t.created_at}-${t.amount}`} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-blue-950 truncate">
                          {t.description || 'Wallet transaction'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {t.created_at ? new Date(t.created_at).toLocaleString() : ''}
                        </div>
                      </div>
                      <div
                        className={[
                          'text-sm font-bold',
                          String(t.txn_type || '').toLowerCase() === 'debit' ? 'text-rose-600' : 'text-emerald-600',
                        ].join(' ')}
                      >
                        {String(t.txn_type || '').toLowerCase() === 'debit' ? '-' : '+'}
                        {money(t.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, RefreshCcw, Trash2 } from 'lucide-react';
import api from '../api';
import { AuthContext } from '../context/AuthContext.js';

const money = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return '$0.00';
  return `$${v.toFixed(2)}`;
};

const num = (v) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return Number.isFinite(n) ? n : 0;
};

export default function AdminDashboard() {
  const { user } = useContext(AuthContext);

  const [stats, setStats] = useState(null);
  const [inventory, setInventory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [restock, setRestock] = useState({});
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const [addBusy, setAddBusy] = useState(false);
  const [addMsg, setAddMsg] = useState('');
  const [addErr, setAddErr] = useState('');
  const [newBook, setNewBook] = useState({
    title: '',
    author_id: '',
    genre_id: '',
    price: '',
    stock: '',
    description: '',
    cover_url: '',
  });

  const isAdmin = user?.role_id === 1;
  const loggedIn = !!user;

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, inv] = await Promise.all([api.get('/admin/dashboard'), api.get('/stock')]);
      setStats(dash.data || null);
      setInventory(Array.isArray(inv.data) ? inv.data : []);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      fetchAll();
    }, 0);
    return () => window.clearTimeout(t);
  }, [fetchAll]);

  const rows = useMemo(() => {
    const arr = [...inventory];
    arr.sort((a, b) => String(a?.title || '').localeCompare(String(b?.title || '')));
    return arr;
  }, [inventory]);

  if (!loggedIn) return <Navigate to="/login" replace />;
  if (!isAdmin) {
    return (
      <div className="px-6 py-10">
        <div className="max-w-5xl mx-auto rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
          Admin access only.
        </div>
      </div>
    );
  }

  const getBookId = (b) => b?.book_id ?? b?.id;
  const getStock = (b) => num(b?.stock ?? b?.on_hand ?? b?.quantity ?? 0);
  const getAuthor = (b) => b?.author_name ?? b?.author ?? '—';
  const getPrice = (b) => b?.price ?? 0;

  const updateRestockField = (bookId, patch) => {
    setRestock((prev) => ({
      ...prev,
      [bookId]: { quantity: '', reason: '', busy: false, msg: '', err: '', ...(prev[bookId] || {}), ...patch },
    }));
  };

  const submitRestock = async (book) => {
    const bookId = getBookId(book);
    const state = restock[bookId] || {};
    const q = Number(state.quantity);
    if (!Number.isFinite(q) || q <= 0) {
      updateRestockField(bookId, { err: 'Enter a valid quantity.' });
      return;
    }

    updateRestockField(bookId, { busy: true, msg: '', err: '' });
    try {
      await api.put(`/stock/${bookId}`, { quantity: q, reason: state.reason || 'restock' });
      updateRestockField(bookId, { busy: false, msg: `Stock updated +${q}.`, quantity: '', reason: '' });
      await fetchAll();
    } catch (e) {
      updateRestockField(bookId, { busy: false, err: e.response?.data?.message || 'Stock update failed.' });
    }
  };

  const deleteBook = async (book) => {
    const bookId = getBookId(book);
    const title = book?.title || 'this book';
    if (!bookId || !window.confirm(`Delete “${title}”? This cannot be undone.`)) return;

    setDeleteBusyId(bookId);
    setAddErr('');
    setError('');
    try {
      await api.delete(`/books/${bookId}`);
      await fetchAll();
    } catch (e2) {
      const msg = e2.response?.data?.message || 'Delete failed.';
      setError(msg);
    } finally {
      setDeleteBusyId(null);
    }
  };

  const submitNewBook = async (e) => {
    e.preventDefault();
    setAddMsg('');
    setAddErr('');
    const payload = {
      title: newBook.title.trim(),
      author_id: Number(newBook.author_id),
      genre_id: Number(newBook.genre_id),
      price: Number(newBook.price),
      stock: newBook.stock === '' ? 0 : Number(newBook.stock),
      description: newBook.description?.trim() || null,
      cover_url: newBook.cover_url?.trim() || null,
    };

    if (!payload.title || !Number.isFinite(payload.author_id) || !Number.isFinite(payload.genre_id) || !Number.isFinite(payload.price)) {
      setAddErr('Title, author_id, genre_id, and price are required.');
      return;
    }

    setAddBusy(true);
    try {
      await api.post('/books', payload);
      setAddMsg('Book created successfully.');
      setNewBook({ title: '', author_id: '', genre_id: '', price: '', stock: '', description: '', cover_url: '' });
      await fetchAll();
    } catch (e2) {
      setAddErr(e2.response?.data?.message || 'Failed to add book.');
    } finally {
      setAddBusy(false);
    }
  };

  return (
    <div className="px-6 py-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-serif font-bold text-blue-950">Admin Dashboard</h1>
            <p className="mt-2 text-slate-600">Inventory management and oversight.</p>
          </div>
          <button
            type="button"
            onClick={fetchAll}
            className="inline-flex items-center gap-2 text-sm font-semibold rounded-full border border-sky-100 bg-white px-4 py-2 hover:bg-sky-50 transition"
            disabled={loading}
          >
            <RefreshCcw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {(error || addErr) && (
          <div className="mt-6 rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
            {error || addErr}
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-600">Total Revenue</div>
            <div className="mt-2 text-2xl font-bold text-blue-950">{money(stats?.total_revenue ?? stats?.totalRevenue ?? 0)}</div>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-600">Low Stock Items</div>
            <div className="mt-2 text-2xl font-bold text-blue-950">{num(stats?.low_stock_count ?? stats?.lowStockCount ?? 0)}</div>
            <div className="mt-1 text-xs text-slate-500">Less than 10 units</div>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-600">Total Books</div>
            <div className="mt-2 text-2xl font-bold text-blue-950">{num(stats?.total_books ?? stats?.totalBooks ?? 0)}</div>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-600">Total Orders</div>
            <div className="mt-2 text-2xl font-bold text-blue-950">{num(stats?.total_orders ?? stats?.totalOrders ?? 0)}</div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-sky-100 bg-white shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-sky-100">
                <h2 className="text-xl font-semibold text-blue-950">Inventory Management</h2>
                <p className="mt-1 text-sm text-slate-600">Restock items and monitor low stock.</p>
              </div>

              {loading ? (
                <div className="p-6 text-slate-600">Loading inventory…</div>
              ) : rows.length === 0 ? (
                <div className="p-6 text-slate-600">No inventory data found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-sky-50 text-slate-700">
                      <tr>
                        <th className="text-left font-semibold px-5 py-3">Title</th>
                        <th className="text-left font-semibold px-5 py-3">Author</th>
                        <th className="text-right font-semibold px-5 py-3">Price</th>
                        <th className="text-right font-semibold px-5 py-3">Stock</th>
                        <th className="text-left font-semibold px-5 py-3">Restock</th>
                        <th className="text-right font-semibold px-5 py-3">Delete</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-100">
                      {rows.map((b) => {
                        const bookId = getBookId(b);
                        const stock = getStock(b);
                        const low = stock < 10;
                        const st = restock[bookId] || {};
                        return (
                          <tr key={bookId ?? b.title}>
                            <td className="px-5 py-4">
                              <div className="font-semibold text-blue-950">{b.title || '—'}</div>
                              {low && (
                                <span className="mt-2 inline-flex text-xs font-semibold px-2.5 py-1 rounded-full border border-amber-100 bg-amber-50 text-amber-700">
                                  Low Stock
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-4 text-slate-700">{getAuthor(b)}</td>
                            <td className="px-5 py-4 text-right font-semibold text-slate-900">{money(getPrice(b))}</td>
                            <td className="px-5 py-4 text-right">
                              <span
                                className={[
                                  'inline-flex text-xs font-semibold px-2.5 py-1 rounded-full border',
                                  stock > 0
                                    ? 'border-emerald-100 bg-emerald-50 text-emerald-700'
                                    : 'border-rose-100 bg-rose-50 text-rose-700',
                                ].join(' ')}
                              >
                                {stock}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  value={st.quantity ?? ''}
                                  onChange={(e) => updateRestockField(bookId, { quantity: e.target.value })}
                                  placeholder="+qty"
                                  inputMode="numeric"
                                  className="w-20 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                                />
                                <input
                                  value={st.reason ?? ''}
                                  onChange={(e) => updateRestockField(bookId, { reason: e.target.value })}
                                  placeholder="reason"
                                  className="w-44 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                                />
                                <button
                                  type="button"
                                  onClick={() => submitRestock(b)}
                                  className="rounded-lg bg-slate-900 text-white px-3 py-2 font-semibold hover:bg-slate-800 transition disabled:opacity-60"
                                  disabled={!!st.busy}
                                >
                                  {st.busy ? 'Updating…' : 'Update'}
                                </button>
                              </div>
                              {st.err && <div className="mt-2 text-xs text-rose-700">{st.err}</div>}
                              {st.msg && <div className="mt-2 text-xs text-emerald-700">{st.msg}</div>}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => deleteBook(b)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition disabled:opacity-50"
                                disabled={deleteBusyId === bookId}
                                title="Remove book from catalog"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {deleteBusyId === bookId ? '…' : 'Delete'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm sticky top-24">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-blue-950">Add New Book</h2>
                <Plus className="h-5 w-5 text-slate-400" />
              </div>

              <form onSubmit={submitNewBook} className="mt-5 space-y-3">
                <input
                  value={newBook.title}
                  onChange={(e) => setNewBook((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Title"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={newBook.author_id}
                    onChange={(e) => setNewBook((p) => ({ ...p, author_id: e.target.value }))}
                    placeholder="author_id"
                    inputMode="numeric"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <input
                    value={newBook.genre_id}
                    onChange={(e) => setNewBook((p) => ({ ...p, genre_id: e.target.value }))}
                    placeholder="genre_id"
                    inputMode="numeric"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={newBook.price}
                    onChange={(e) => setNewBook((p) => ({ ...p, price: e.target.value }))}
                    placeholder="Price"
                    inputMode="decimal"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <input
                    value={newBook.stock}
                    onChange={(e) => setNewBook((p) => ({ ...p, stock: e.target.value }))}
                    placeholder="Initial stock"
                    inputMode="numeric"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <textarea
                  value={newBook.description}
                  onChange={(e) => setNewBook((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Description (optional)"
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <input
                  value={newBook.cover_url}
                  onChange={(e) => setNewBook((p) => ({ ...p, cover_url: e.target.value }))}
                  placeholder="Cover URL (optional)"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                />

                <button
                  type="submit"
                  className="w-full rounded-lg bg-accent text-white py-3 font-semibold hover:bg-sky-700 transition disabled:opacity-60"
                  disabled={addBusy}
                >
                  {addBusy ? 'Creating…' : 'Create Book'}
                </button>

                {addMsg && (
                  <div className="text-sm rounded-lg px-3 py-2 border border-emerald-100 bg-emerald-50 text-emerald-700">
                    {addMsg}
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


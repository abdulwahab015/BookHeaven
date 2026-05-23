import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Filter, X } from 'lucide-react';
import api from '../api';
import BookCard from '../components/BookCard';
import { AuthContext } from '../context/AuthContext.js';
import { CartContext } from '../context/CartContext.js';

export default function Shop() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useContext(AuthContext);
  const cart = useContext(CartContext);

  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [draft, setDraft] = useState({
    q: '',
    genre: '',
    author: '',
    min: '',
    max: '',
  });

  const [wishlistState, setWishlistState] = useState({
    loading: false,
    message: '',
    bookId: null,
  });

  const [cartState, setCartState] = useState({
    loading: false,
    message: '',
    bookId: null,
  });

  const spKey = searchParams.toString();

  useEffect(() => {
    setDraft({
      q: searchParams.get('q') || '',
      genre: searchParams.get('genre') || '',
      author: searchParams.get('author') || '',
      min: searchParams.get('min') || '',
      max: searchParams.get('max') || '',
    });
  }, [spKey]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await api.get('/genres');
        if (alive && Array.isArray(res.data)) setGenres(res.data);
      } catch {
        if (alive) setGenres([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const params = {};
        const q = (searchParams.get('q') || '').trim();
        const genre = (searchParams.get('genre') || '').trim();
        const author = (searchParams.get('author') || '').trim();
        const min = (searchParams.get('min') || '').trim();
        const max = (searchParams.get('max') || '').trim();
        if (q) params.search = q;
        if (genre) params.genre = genre;
        if (author) params.author = author;
        if (min) params.min_price = min;
        if (max) params.max_price = max;
        const res = await api.get('/books', { params });
        if (!alive) return;
        setBooks(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        if (!alive) return;
        setError(e.response?.data?.message || 'Failed to load books.');
      } finally {
        if (alive) setLoading(false);
      }
    };
    run();
    return () => {
      alive = false;
    };
  }, [spKey]);

  const sorted = useMemo(() => {
    const arr = [...books];
    arr.sort((a, b) => String(a?.title || '').localeCompare(String(b?.title || '')));
    return arr;
  }, [books]);

  const hasActiveFilters = Boolean(
    (searchParams.get('q') || '').trim() ||
      (searchParams.get('genre') || '').trim() ||
      (searchParams.get('author') || '').trim() ||
      (searchParams.get('min') || '').trim() ||
      (searchParams.get('max') || '').trim(),
  );

  const applyFilters = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (draft.q.trim()) p.set('q', draft.q.trim());
    if (draft.genre) p.set('genre', draft.genre);
    if (draft.author.trim()) p.set('author', draft.author.trim());
    if (draft.min.trim()) p.set('min', draft.min.trim());
    if (draft.max.trim()) p.set('max', draft.max.trim());
    setSearchParams(p, { replace: true });
  };

  const clearFilters = () => {
    setDraft({ q: '', genre: '', author: '', min: '', max: '' });
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const addToWishlist = async (bookId) => {
    if (!user) {
      navigate('/login', { state: { from: '/shop' } });
      return;
    }
    setWishlistState({ loading: true, message: '', bookId });
    try {
      await api.post('/wishlist', { book_id: bookId });
      setWishlistState({ loading: false, message: 'Saved to your wishlist.', bookId });
    } catch (e) {
      const msg =
        e.response?.status === 409
          ? 'Already in your wishlist.'
          : e.response?.data?.message || 'Could not add to wishlist.';
      setWishlistState({ loading: false, message: msg, bookId });
    } finally {
      window.setTimeout(() => {
        setWishlistState((s) => (s.bookId === bookId ? { loading: false, message: '', bookId: null } : s));
      }, 2000);
    }
  };

  const addToCart = async (bookId) => {
    if (!user) {
      navigate('/login', { state: { from: '/shop' } });
      return;
    }
    if (!cart?.addToCart) return;
    setCartState({ loading: true, message: '', bookId });
    try {
      await cart.addToCart(bookId, 1);
      setCartState({ loading: false, message: 'Added to cart.', bookId });
    } catch (e) {
      const msg = e.response?.data?.message || 'Could not add to cart.';
      setCartState({ loading: false, message: msg, bookId });
    } finally {
      window.setTimeout(() => {
        setCartState((s) => (s.bookId === bookId ? { loading: false, message: '', bookId: null } : s));
      }, 2200);
    }
  };

  const qActive = (searchParams.get('q') || '').trim();

  return (
    <div className="px-6 py-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-serif font-bold text-blue-950">Shop</h1>
            <p className="mt-2 text-slate-600">
              {hasActiveFilters ? (
                <>
                  {qActive ? (
                    <>
                      Search: <span className="font-semibold text-blue-950">{`"${qActive}"`}</span>
                      {searchParams.get('genre') || searchParams.get('author') ? ' · ' : null}
                    </>
                  ) : null}
                  Filters applied —{' '}
                  <button type="button" onClick={clearFilters} className="font-medium text-accent hover:underline">
                    Clear all
                  </button>
                </>
              ) : (
                'Browse our collection, add to your cart, or save favorites for later.'
              )}
            </p>
          </div>
        </div>

        <form
          onSubmit={applyFilters}
          className="mt-8 rounded-2xl border border-sky-100 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Filter className="h-5 w-5 text-sky-600" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Filters</h2>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-rose-600 hover:text-rose-800"
              >
                <X className="h-4 w-4" />
                Reset
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Search</label>
              <input
                value={draft.q}
                onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))}
                placeholder="Title or author"
                className="w-full rounded-lg border border-sky-100 bg-sky-50/50 px-3 py-2 text-sm text-blue-950 focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Genre</label>
              <select
                value={draft.genre}
                onChange={(e) => setDraft((d) => ({ ...d, genre: e.target.value }))}
                className="w-full rounded-lg border border-sky-100 bg-sky-50/50 px-3 py-2 text-sm text-blue-950 focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              >
                <option value="">All genres</option>
                {genres.map((g) => (
                  <option key={g.genre_id} value={g.genre_name}>
                    {g.genre_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Author contains</label>
              <input
                value={draft.author}
                onChange={(e) => setDraft((d) => ({ ...d, author: e.target.value }))}
                placeholder="e.g. Rowling"
                className="w-full rounded-lg border border-sky-100 bg-sky-50/50 px-3 py-2 text-sm text-blue-950 focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Min price</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={draft.min}
                onChange={(e) => setDraft((d) => ({ ...d, min: e.target.value }))}
                placeholder="0"
                className="w-full rounded-lg border border-sky-100 bg-sky-50/50 px-3 py-2 text-sm text-blue-950 focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Max price</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={draft.max}
                onChange={(e) => setDraft((d) => ({ ...d, max: e.target.value }))}
                placeholder="Any"
                className="w-full rounded-lg border border-sky-100 bg-sky-50/50 px-3 py-2 text-sm text-blue-950 focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="submit"
              className="rounded-lg bg-blue-950 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-900 transition"
            >
              Apply filters
            </button>
          </div>
        </form>

        <div className="mt-8">
          {loading && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-64 rounded-2xl border border-sky-100 bg-white animate-pulse" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
              {error}
            </div>
          )}

          {!loading && !error && sorted.length === 0 && (
            <div className="rounded-xl border border-sky-100 bg-white px-6 py-10 text-center text-slate-600">
              No books match these filters.
            </div>
          )}

          {!loading && !error && sorted.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {sorted.map((b) => (
                <BookCard
                  key={b.book_id ?? b.id ?? b.title}
                  book={b}
                  onWishlist={addToWishlist}
                  wishlistState={wishlistState}
                  onAddToCart={addToCart}
                  cartState={cartState}
                  compact
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import api from '../api';
import BookCard from '../components/BookCard';

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/wishlist');
        if (!alive) return;
        setItems(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        if (!alive) return;
        setError(e.response?.data?.message || 'Failed to load wishlist.');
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
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-serif font-bold text-blue-950">Wishlist</h1>
        <p className="mt-2 text-slate-600">Your saved books.</p>

        <div className="mt-8">
          {loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-44 rounded-2xl border border-sky-100 bg-white animate-pulse" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
              {error}
            </div>
          )}

          {!loading && !error && items.length === 0 && (
            <div className="rounded-xl border border-sky-100 bg-white px-6 py-10 text-center text-slate-600">
              Your wishlist is empty.
            </div>
          )}

          {!loading && !error && items.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((b) => (
                <BookCard key={b.wishlist_id ?? b.book_id ?? b.title} book={b} clickable />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


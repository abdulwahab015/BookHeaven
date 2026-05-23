import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Star, ShoppingCart } from 'lucide-react';
import api from '../api';
import { AuthContext } from '../context/AuthContext.js';
import { CartContext } from '../context/CartContext.js';

const formatPrice = (price) => {
  const n = typeof price === 'string' ? Number(price) : price;
  if (Number.isFinite(n)) return `$${n.toFixed(2)}`;
  return '$0.00';
};

const Stars = ({ value }) => {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <div className="flex items-center gap-1" aria-label={`Rating ${v} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={[
            'h-4 w-4',
            i < Math.round(v) ? 'text-amber-500 fill-amber-500' : 'text-slate-300',
          ].join(' ')}
        />
      ))}
    </div>
  );
};

export default function BookDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const cart = useContext(CartContext);
  const [book, setBook] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [coverErr, setCoverErr] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState(false);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartMsg, setCartMsg] = useState('');

  useEffect(() => {
    let alive = true;
    const run = async () => {
      setLoading(true);
      setError('');
      setReviewMsg('');
      setReviewErr(false);
      setCoverErr(false);
      try {
        const [b, r] = await Promise.all([
          api.get(`/books/${id}`),
          api.get(`/reviews/book/${id}`),
        ]);
        if (!alive) return;
        setBook(b.data || null);
        setReviews(Array.isArray(r.data) ? r.data : []);
      } catch (e) {
        if (!alive) return;
        setError(e.response?.data?.message || 'Failed to load book details.');
      } finally {
        if (alive) setLoading(false);
      }
    };
    run();
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!user) {
      setReviewRating(5);
      setReviewText('');
      return;
    }
    const mine = reviews.find((row) => Number(row.user_id) === Number(user.user_id));
    if (mine) {
      setReviewRating(Number(mine.rating) || 5);
      setReviewText(mine.review_text || '');
    } else {
      setReviewRating(5);
      setReviewText('');
    }
  }, [user, reviews]);

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) return;
    setReviewBusy(true);
    setReviewMsg('');
    setReviewErr(false);
    try {
      await api.post('/reviews', {
        book_id: Number(id),
        rating: Number(reviewRating),
        review_text: reviewText.trim() || undefined,
      });
      setReviewMsg('Your review was saved.');
      setReviewErr(false);
      const [b, r] = await Promise.all([
        api.get(`/books/${id}`),
        api.get(`/reviews/book/${id}`),
      ]);
      setBook(b.data || null);
      setReviews(Array.isArray(r.data) ? r.data : []);
    } catch (err) {
      setReviewMsg(err.response?.data?.message || 'Could not save review.');
      setReviewErr(true);
    } finally {
      setReviewBusy(false);
    }
  };

  const stock = Number(book?.stock ?? 0);
  const inStock = stock > 0;

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/books/${id}` } });
      return;
    }
    if (!inStock || !cart?.addToCart) return;
    setCartBusy(true);
    setCartMsg('');
    try {
      await cart.addToCart(Number(id), 1);
      setCartMsg('Added to cart.');
    } catch (err) {
      setCartMsg(err.response?.data?.message || 'Could not add to cart.');
    } finally {
      setCartBusy(false);
    }
  };

  const rating = useMemo(() => {
    const v = book?.avg_rating;
    return v === null || v === undefined ? null : Number(v);
  }, [book]);

  const myReview = useMemo(
    () => (user ? reviews.find((row) => Number(row.user_id) === Number(user.user_id)) : null),
    [user, reviews],
  );

  const coverSrc = book?.cover_url?.trim();

  return (
    <div className="px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <Link to="/shop" className="text-sm font-medium text-accent hover:underline">
            ← Back to Shop
          </Link>
        </div>

        {loading && (
          <div className="mt-6 rounded-2xl border border-sky-100 bg-white p-6 animate-pulse">
            <div className="h-8 w-2/3 bg-sky-50 rounded" />
            <div className="mt-3 h-4 w-1/3 bg-sky-50 rounded" />
            <div className="mt-6 h-28 bg-sky-50 rounded" />
          </div>
        )}

        {!loading && error && (
          <div className="mt-6 rounded-xl border border-rose-100 bg-rose-50 text-rose-700 px-4 py-3">
            {error}
          </div>
        )}

        {!loading && !error && book && (
          <>
            <div className="mt-6 rounded-2xl border border-sky-100 bg-white shadow-sm overflow-hidden">
              {coverSrc && !coverErr ? (
                <div className="relative aspect-[16/9] w-full bg-sky-50 md:hidden">
                  <img
                    src={coverSrc}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-top"
                    onError={() => setCoverErr(true)}
                  />
                </div>
              ) : null}
              <div className="grid gap-0 md:grid-cols-[minmax(0,220px)_1fr]">
                {coverSrc && !coverErr ? (
                  <div className="relative hidden aspect-[2/3] w-full bg-sky-50 md:block md:min-h-[280px]">
                    <img
                      src={coverSrc}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={() => setCoverErr(true)}
                    />
                  </div>
                ) : (
                  <div className="hidden md:block min-h-[200px] bg-gradient-to-b from-sky-100 to-sky-50" aria-hidden />
                )}
                <div className="bg-gradient-to-r from-sky-50 to-white px-6 py-6">
                  <h1 className="text-4xl font-serif font-bold text-blue-950">{book.title}</h1>
                  <p className="mt-2 text-slate-600">
                    {book.author_name ? `by ${book.author_name}` : '—'}
                    {book.genre_name ? <span className="text-slate-400"> • </span> : null}
                    {book.genre_name ? book.genre_name : null}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <div className="text-xl font-semibold text-blue-950">{formatPrice(book.price)}</div>
                    <span
                      className={[
                        'text-xs font-semibold px-2.5 py-1 rounded-full border',
                        inStock
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-rose-50 text-rose-700 border-rose-100',
                      ].join(' ')}
                    >
                      {inStock ? `In stock (${stock})` : 'Out of stock'}
                    </span>
                    {(rating !== null || reviews.length > 0) && (
                      <div className="flex items-center gap-2 text-sm text-slate-700">
                        {rating !== null && <Stars value={rating} />}
                        <span className="text-slate-500">
                          {rating !== null && Number.isFinite(rating) ? `${rating.toFixed(2)} · ` : null}
                          {book.review_count ?? reviews.length} review
                          {(book.review_count ?? reviews.length) === 1 ? '' : 's'}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      disabled={!inStock || cartBusy}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      {cartBusy ? 'Adding…' : 'Add to cart'}
                    </button>
                    <Link to="/cart" className="text-sm font-medium text-accent hover:underline">
                      View cart
                    </Link>
                  </div>
                  {cartMsg ? (
                    <p
                      className={`mt-2 text-sm ${cartMsg === 'Added to cart.' ? 'text-emerald-700' : 'text-rose-600'}`}
                    >
                      {cartMsg}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="px-6 py-6 border-t border-sky-100">
                <h2 className="text-lg font-semibold text-blue-950">Description</h2>
                <p className="mt-2 text-slate-700 leading-relaxed">
                  {book.description || 'No description available.'}
                </p>
              </div>
            </div>

            <div className="mt-10">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h2 className="text-2xl font-serif font-bold text-blue-950">Reviews</h2>
              </div>

              <div className="mt-4 rounded-xl border border-sky-100 bg-white p-6 shadow-sm">
                {!user ? (
                  <p className="text-slate-600">
                    <Link to="/login" className="font-medium text-accent hover:underline">
                      Log in
                    </Link>{' '}
                    to rate this book and write a review.
                  </p>
                ) : (
                  <form onSubmit={submitReview} className="space-y-4">
                    <p className="text-sm font-medium text-blue-950">
                      {myReview ? 'Update your review' : 'Write a review'}
                    </p>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                        Rating
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setReviewRating(n)}
                            className={[
                              'rounded-lg border px-3 py-1.5 text-sm font-medium transition',
                              Number(reviewRating) === n
                                ? 'border-amber-400 bg-amber-50 text-amber-900'
                                : 'border-sky-100 bg-white text-slate-700 hover:border-sky-200',
                            ].join(' ')}
                          >
                            {n}★
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="review-text"
                        className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2"
                      >
                        Comments (optional)
                      </label>
                      <textarea
                        id="review-text"
                        rows={4}
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        className="w-full rounded-xl border border-sky-100 bg-slate-50/50 px-4 py-3 text-slate-800 placeholder:text-slate-400 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                        placeholder="What did you think about this book?"
                      />
                    </div>
                    {reviewMsg && (
                      <p className={reviewErr ? 'text-sm text-rose-600' : 'text-sm text-emerald-700'}>{reviewMsg}</p>
                    )}
                    <button
                      type="submit"
                      disabled={reviewBusy}
                      className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-900 disabled:opacity-60"
                    >
                      {reviewBusy ? 'Saving…' : myReview ? 'Update review' : 'Submit review'}
                    </button>
                  </form>
                )}
              </div>

              <div className="mt-6 space-y-4">
                {reviews.length === 0 ? (
                  <div className="rounded-xl border border-sky-100 bg-white px-6 py-8 text-slate-600">
                    No reviews yet.
                  </div>
                ) : (
                  reviews.map((rv) => (
                    <div
                      key={`${rv.user_id}-${rv.created_at}`}
                      className="rounded-xl border border-sky-100 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="font-semibold text-blue-950">
                          {rv.name || 'Anonymous'}
                          {user && Number(rv.user_id) === Number(user.user_id) ? (
                            <span className="ml-2 text-xs font-normal text-amber-700">(you)</span>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <Stars value={rv.rating} />
                          <span className="text-xs text-slate-500">
                            {rv.created_at ? new Date(rv.created_at).toLocaleDateString() : ''}
                          </span>
                        </div>
                      </div>
                      {rv.review_text && (
                        <p className="mt-3 text-slate-700 leading-relaxed">{rv.review_text}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}


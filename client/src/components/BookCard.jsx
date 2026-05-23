import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';

const formatPrice = (price) => {
  const n = typeof price === 'string' ? Number(price) : price;
  if (Number.isFinite(n)) return `$${n.toFixed(2)}`;
  return '$0.00';
};

export default function BookCard({
  book,
  onWishlist,
  wishlistState,
  onAddToCart,
  cartState,
  clickable = true,
  compact = false,
}) {
  const id = book?.book_id ?? book?.id;
  const stock = Number(book?.stock ?? 0);
  const inStock = stock > 0;
  const cover = book?.cover_url?.trim();
  const [imgErr, setImgErr] = useState(false);
  const cartBusy = cartState?.loading && cartState?.bookId === id;
  const cartMsg = cartState?.message && cartState?.bookId === id ? cartState.message : '';

  const pad = compact ? 'p-3' : 'p-5';
  const coverWrap = compact
    ? '-mx-3 -mt-3 mb-2 aspect-[3/4] max-h-[200px] w-[calc(100%+1.5rem)] overflow-hidden rounded-xl bg-sky-50'
    : '-mx-5 -mt-5 mb-3 aspect-[3/4] w-[calc(100%+2.5rem)] overflow-hidden bg-sky-50';
  const titleCls = compact
    ? 'text-sm font-semibold text-blue-950 leading-snug line-clamp-2'
    : 'text-lg font-serif font-bold text-blue-950 leading-snug line-clamp-2';
  const authorCls = compact ? 'mt-1 text-xs text-slate-600 line-clamp-1' : 'mt-2 text-sm text-slate-600 line-clamp-1';
  const priceCls = compact ? 'text-sm font-bold text-blue-950' : 'text-base font-semibold text-blue-950';
  const iconBtnCart = compact
    ? 'rounded-full border border-sky-100 bg-white/90 p-1.5 text-slate-700 shadow-sm hover:bg-emerald-50 hover:text-emerald-700 transition disabled:opacity-60'
    : 'rounded-full border border-sky-100 bg-white/90 p-2 text-slate-700 shadow-sm hover:bg-emerald-50 hover:text-emerald-700 transition disabled:opacity-60';
  const iconBtnHeart = compact
    ? 'rounded-full border border-sky-100 bg-white/90 p-1.5 text-slate-700 shadow-sm hover:bg-rose-50 hover:text-rose-600 transition disabled:opacity-60'
    : 'rounded-full border border-sky-100 bg-white/90 p-2 text-slate-700 shadow-sm hover:bg-rose-50 hover:text-rose-600 transition disabled:opacity-60';
  const iconSz = compact ? 'h-4 w-4' : 'h-5 w-5';
  const buyCls = compact
    ? 'text-xs font-semibold rounded-lg bg-blue-950 text-white px-3 py-1.5 hover:bg-blue-900 transition disabled:opacity-50 disabled:cursor-not-allowed'
    : 'text-sm font-semibold rounded-lg bg-blue-950 text-white px-4 py-2 hover:bg-blue-900 transition disabled:opacity-50 disabled:cursor-not-allowed';

  const Card = (
    <div
      className={[
        'group relative h-full rounded-2xl border border-sky-100 bg-white shadow-sm transition hover:shadow-md hover:-translate-y-0.5 overflow-hidden',
        compact ? '' : 'hover:shadow-lg',
      ].join(' ')}
    >
      {!compact ? (
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-sky-50 to-transparent" />
      ) : null}

      <div className={`relative ${pad} flex flex-col h-full`}>
        {cover && !imgErr ? (
          <div className={coverWrap}>
            <img
              src={cover}
              alt=""
              className="h-full w-full object-cover"
              onError={() => setImgErr(true)}
            />
          </div>
        ) : null}
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className={titleCls}>{book?.title}</h3>
              <div className="flex shrink-0 items-center gap-0.5">
                {onAddToCart && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onAddToCart(id);
                    }}
                    className={iconBtnCart}
                    aria-label="Add to cart"
                    disabled={!id || !inStock || cartBusy}
                    title={inStock ? 'Add to cart' : 'Out of stock'}
                  >
                    <ShoppingCart className={iconSz} />
                  </button>
                )}
                {onWishlist && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onWishlist(id);
                    }}
                    className={iconBtnHeart}
                    aria-label="Add to Wishlist"
                    disabled={!id || wishlistState?.loading}
                    title="Add to Wishlist"
                  >
                    <Heart className={iconSz} />
                  </button>
                )}
              </div>
            </div>

            <p className={authorCls}>{book?.author_name ? `by ${book.author_name}` : '—'}</p>
          </div>
        </div>

        <div className={compact ? 'mt-2 flex items-center justify-between gap-2' : 'mt-4 flex items-center justify-between gap-3'}>
          <div className={priceCls}>{formatPrice(book?.price)}</div>
          <span
            className={[
              'font-semibold rounded-full border',
              compact ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1',
              inStock
                ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                : 'bg-rose-50 text-rose-700 border-rose-100',
            ].join(' ')}
          >
            {inStock ? (compact ? `${stock}` : `In stock (${stock})`) : 'Out'}
          </span>
        </div>

        {onAddToCart && cartMsg && (
          <div
            className={[
              'rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-800',
              compact ? 'mt-2 text-xs px-2 py-1' : 'mt-3 text-sm px-3 py-2',
            ].join(' ')}
          >
            {cartMsg}
          </div>
        )}

        {wishlistState?.message && wishlistState?.bookId === id && (
          <div
            className={[
              'text-slate-700 bg-sky-50 border border-sky-100 rounded-lg',
              compact ? 'mt-2 text-xs px-2 py-1' : 'mt-4 text-sm px-3 py-2',
            ].join(' ')}
          >
            {wishlistState.message}
          </div>
        )}

        <div className={compact ? 'mt-3 flex items-center justify-between gap-2' : 'mt-auto pt-5 flex items-center justify-between gap-2'}>
          {onAddToCart && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onAddToCart(id);
              }}
              disabled={!id || !inStock || cartBusy}
              className={buyCls}
            >
              {cartBusy ? 'Adding…' : 'Buy'}
            </button>
          )}
          <span
            className={[
              'font-medium text-accent transition ml-auto',
              compact ? 'text-[10px] opacity-70 group-hover:opacity-100' : 'text-sm opacity-0 group-hover:opacity-100',
            ].join(' ')}
          >
            Details →
          </span>
        </div>
      </div>
    </div>
  );

  if (!clickable || !id) return Card;
  return (
    <Link to={`/books/${id}`} className="block h-full">
      {Card}
    </Link>
  );
}

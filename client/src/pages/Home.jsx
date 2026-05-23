import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, MapPin, Mail, Phone, Sparkles, ShoppingCart } from 'lucide-react';
import api from '../api';
import { AuthContext } from '../context/AuthContext.js';

const formatPrice = (price) => {
  const n = typeof price === 'string' ? Number(price) : price;
  if (Number.isFinite(n)) return `$${n.toFixed(2)}`;
  return '$0.00';
};

export default function Home() {
  const { user } = useContext(AuthContext);
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aboutImgFailed, setAboutImgFailed] = useState(false);
  const [trendingCoverErr, setTrendingCoverErr] = useState({});

  useEffect(() => {
    let alive = true;
    const run = async () => {
      setLoading(true);
      try {
        let list = [];
        try {
          const top = await api.get('/books/top5');
          if (alive && Array.isArray(top.data) && top.data.length) list = top.data;
        } catch {}
        if (!list.length) {
          const res = await api.get('/books');
          if (alive && Array.isArray(res.data)) {
            const sorted = [...res.data].sort((a, b) => {
              const ra = Number(a.avg_rating) || 0;
              const rb = Number(b.avg_rating) || 0;
              return rb - ra;
            });
            list = sorted.slice(0, 6);
          }
        }
        if (alive) setTrending(list.slice(0, 6));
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
    <div className="flex flex-col">
      <section className="relative overflow-hidden border-b border-sky-100/80">
        <div
          className="absolute inset-0 bg-gradient-to-br from-sky-200/90 via-sky-50 to-white pointer-events-none"
          aria-hidden
        />
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl" aria-hidden />
        <div className="absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-cyan-200/40 blur-3xl" aria-hidden />

        <div className="relative max-w-5xl mx-auto px-6 py-20 md:py-28 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-white/70 px-4 py-1.5 text-sm font-medium text-sky-800 shadow-sm backdrop-blur-sm">
            <Sparkles className="h-4 w-4 text-sky-500" />
            Curated reads & cozy discovery
          </div>
          <h1 className="mt-6 text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-blue-950 tracking-tight leading-tight">
            Stories worth staying up for.
          </h1>
          <p className="mt-5 text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Book Heaven is your online nook for bestsellers, hidden gems and the next title on your shelf. Delivered
            with the calm of a quiet afternoon in the stacks.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-950 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-sky-900/20 hover:bg-blue-900 transition"
            >
              Shop Now
              <ArrowRight className="h-5 w-5" />
            </Link>
            {user ? (
              <Link
                to="/cart"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-sky-200 bg-white/80 px-6 py-3.5 text-base font-semibold text-blue-950 hover:bg-sky-50 transition"
              >
                <ShoppingCart className="h-5 w-5 text-sky-600" />
                View cart
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-sky-200 bg-white/80 px-6 py-3.5 text-base font-semibold text-blue-950 hover:bg-sky-50 transition"
              >
                <BookOpen className="h-5 w-5 text-sky-600" />
                Sign in
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="bg-gradient-to-b from-white to-sky-50/60 px-6 py-16 md:py-20">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl md:text-4xl font-serif font-bold text-blue-950">Trending books</h2>
              <p className="mt-2 text-slate-600">What readers are loving right now.</p>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-sky-700 hover:text-blue-950 hover:underline">
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[3/5] rounded-2xl bg-sky-100/80 animate-pulse" />
              ))}
            </div>
          ) : trending.length === 0 ? (
            <p className="mt-10 text-center text-slate-600 rounded-2xl border border-sky-100 bg-white py-12">
              No books to show yet.{' '}
              <Link to="/shop" className="font-medium text-accent hover:underline">
                Browse the shop
              </Link>
              .
            </p>
          ) : (
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
              {trending.map((b) => {
                const id = b.book_id ?? b.id;
                const cover = b.cover_url?.trim();
                const showCover = cover && id != null && !trendingCoverErr[id];
                return (
                  <Link
                    key={id ?? b.title}
                    to={id ? `/books/${id}` : '/shop'}
                    className="group rounded-2xl border border-sky-100 bg-white p-3 shadow-sm transition hover:shadow-md hover:-translate-y-0.5"
                  >
                    <div className="aspect-[3/4] overflow-hidden rounded-xl bg-sky-50">
                      {showCover ? (
                        <img
                          src={cover}
                          alt=""
                          className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                          onError={() => setTrendingCoverErr((prev) => ({ ...prev, [id]: true }))}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-sky-100 to-sky-50">
                          <BookOpen className="h-10 w-10 text-sky-300" />
                        </div>
                      )}
                    </div>
                    <h3 className="mt-3 line-clamp-2 text-sm font-semibold text-blue-950 group-hover:text-sky-800">
                      {b.title}
                    </h3>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">{b.author_name || '—'}</p>
                    <p className="mt-2 text-sm font-bold text-blue-950">{formatPrice(b.price)}</p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-sky-100 bg-white px-6 py-16 md:py-20">
        <div className="max-w-7xl mx-auto">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-14 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-serif font-bold text-blue-950">About us</h2>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Book Heaven started as a simple idea: bring the warmth of a neighborhood bookstore to your screen.
                We hand-pick titles across fiction, science, mystery and more. So you can discover your next favorite
                without the overwhelm.
              </p>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Whether you are stocking a classroom shelf or unwinding after a long day, we are here to help you find
                the right story at the right moment.
              </p>
            </div>
            <div className="relative overflow-hidden rounded-2xl border border-sky-100 bg-sky-50 shadow-sm aspect-[4/3] lg:aspect-auto lg:min-h-[280px]">
              {!aboutImgFailed ? (
                <img
                  src="/about-us.jpg"
                  alt="Book Heaven — our space for readers"
                  className="h-full w-full object-cover"
                  onError={() => setAboutImgFailed(true)}
                />
              ) : (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 p-8 text-center text-slate-500">
                  <BookOpen className="h-14 w-14 text-sky-300" />
                  <p className="text-sm max-w-xs">Store photo coming soon.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-sky-100 bg-gradient-to-b from-sky-50/80 to-white px-6 py-16 md:py-20">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-blue-950">Contact us</h2>
          <p className="mt-4 text-slate-600 leading-relaxed">
            Questions about an order, a title or partnering with Book Heaven? Reach out. We read every message.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-3 text-left">
            <a
              href="mailto:hello@bookheaven.example"
              className="flex gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm hover:border-sky-200 transition"
            >
              <Mail className="h-5 w-5 shrink-0 text-sky-600 mt-0.5" />
              <div>
                <div className="text-xs font-semibold uppercase text-slate-500">Email</div>
                <div className="text-sm font-medium text-blue-950 mt-1">wahab@bookheaven.com</div>
              </div>
            </a>
            <div className="flex gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
              <Phone className="h-5 w-5 shrink-0 text-sky-600 mt-0.5" />
              <div>
                <div className="text-xs font-semibold uppercase text-slate-500">Phone</div>
                <div className="text-sm font-medium text-blue-950 mt-1">+92 (317) 1234567</div>
              </div>
            </div>
            <div className="flex gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm sm:col-span-1">
              <MapPin className="h-5 w-5 shrink-0 text-sky-600 mt-0.5" />
              <div>
                <div className="text-xs font-semibold uppercase text-slate-500">Visit</div>
                <div className="text-sm font-medium text-blue-950 mt-1">123 Story Lane, Readers City</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Mail, MessageCircle, Rss, Share2 } from 'lucide-react';

const linkClass = 'text-sky-100/90 hover:text-white transition text-sm';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-slate-900 text-sky-50 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-6 py-12 md:py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-8">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 font-serif text-xl font-bold text-white">
              Book Heaven
            </Link>
            <p className="mt-3 text-sm text-sky-200/80 max-w-md leading-relaxed">
              Independent bookstore vibes, online. Discover your next read with curated picks and a wallet-friendly
              checkout.
            </p>
            <div className="mt-6 flex items-center gap-4">
              <a href="#" className="rounded-full bg-slate-800 p-2.5 text-sky-200 hover:bg-slate-700 hover:text-white transition" aria-label="Share">
                <Share2 className="h-5 w-5" />
              </a>
              <a href="#" className="rounded-full bg-slate-800 p-2.5 text-sky-200 hover:bg-slate-700 hover:text-white transition" aria-label="Messages">
                <MessageCircle className="h-5 w-5" />
              </a>
              <a href="#" className="rounded-full bg-slate-800 p-2.5 text-sky-200 hover:bg-slate-700 hover:text-white transition" aria-label="RSS feed">
                <Rss className="h-5 w-5" />
              </a>
              <a href="#" className="rounded-full bg-slate-800 p-2.5 text-sky-200 hover:bg-slate-700 hover:text-white transition" aria-label="Email">
                <Mail className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300/90">Explore</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link to="/shop" className={linkClass}>
                  Shop
                </Link>
              </li>
              <li>
                <a href="#" className={linkClass}>
                  About Us
                </a>
              </li>
              <li>
                <a href="#" className={linkClass}>
                  Contact
                </a>
              </li>
              <li>
                <a href="#" className={linkClass}>
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-300/90">Account</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link to="/login" className={linkClass}>
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className={linkClass}>
                  Register
                </Link>
              </li>
              <li>
                <Link to="/orders" className={linkClass}>
                  Orders
                </Link>
              </li>
              <li>
                <Link to="/wallet" className={linkClass}>
                  Wallet
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-sky-300/80">
          <p>© {year} Book Heaven. All rights reserved.</p>
          <p className="text-sky-400/70">Made for readers, powered by good books.</p>
        </div>
      </div>
    </footer>
  );
}

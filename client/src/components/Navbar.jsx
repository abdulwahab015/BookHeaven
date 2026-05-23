import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Home,
  BookOpen,
  LogOut,
  Wallet,
  ClipboardList,
  ShieldCheck,
  Heart,
  Search,
  UserCircle2,
  ChevronDown,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext.js';
import { CartContext } from '../context/CartContext.js';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const cart = useContext(CartContext);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const menuRef = useRef(null);

  const cartCount = useMemo(
    () => (cart?.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 0), 0),
    [cart?.items],
  );

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    if (q) navigate(`/shop?q=${encodeURIComponent(q)}`);
    else navigate('/shop');
    setMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-sky-100/90 bg-white/90 backdrop-blur-md shadow-sm text-primary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex h-[4.25rem] items-center gap-3 sm:gap-4">
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="flex items-center gap-2 sm:gap-3 text-xl sm:text-2xl font-serif font-bold text-blue-900 transition-transform hover:scale-[1.02]"
            >
              <img src="/Book Heaven.png" alt="Book Heaven Logo" className="h-11 sm:h-12 w-auto object-contain" />
              <span className="hidden sm:inline">Book Heaven</span>
            </Link>
            <Link
              to="/"
              className="hidden md:inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-sky-50 hover:text-blue-950 transition-colors"
            >
              <Home className="h-4 w-4" />
              Home
            </Link>
            <Link
              to="/shop"
              className="hidden md:inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-sky-50 hover:text-blue-950 transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              Shop
            </Link>
          </div>

          <form
            onSubmit={handleSearch}
            className="hidden min-w-0 flex-1 justify-center px-2 md:flex"
            role="search"
          >
            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search books or authors…"
                className="w-full rounded-full border border-sky-200/90 bg-sky-50/50 py-2.5 pl-10 pr-4 text-sm text-blue-950 placeholder:text-slate-400 shadow-inner focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200/80"
                aria-label="Search catalog"
              />
            </div>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              to="/cart"
              className="relative inline-flex items-center justify-center rounded-full p-2.5 text-slate-600 hover:bg-sky-50 hover:text-blue-950 transition"
              aria-label={`Shopping cart${cartCount ? `, ${cartCount} items` : ''}`}
            >
              <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
              {cartCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-white">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              ) : null}
            </Link>

            {user ? (
              <div className="relative pl-1" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-1 rounded-full border border-sky-100 bg-sky-50/80 py-1.5 pl-2 pr-2 sm:pr-3 text-sm font-medium text-blue-950 shadow-sm hover:bg-sky-100/80 transition"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  <UserCircle2 className="h-7 w-7 text-sky-700 sm:h-8 sm:w-8" />
                  <span className="hidden max-w-[7rem] truncate sm:inline text-left text-xs text-slate-600">
                    {user.name || 'Account'}
                  </span>
                  <ChevronDown
                    className={`hidden h-4 w-4 text-slate-500 transition sm:block ${menuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {menuOpen ? (
                  <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-sky-100 bg-white py-1 shadow-lg ring-1 ring-slate-900/5">
                    <div className="border-b border-sky-50 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-blue-950">{user.name}</p>
                      <p className="truncate text-xs text-slate-500">Signed in</p>
                    </div>
                    <Link
                      to="/wishlist"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-sky-50"
                    >
                      <Heart className="h-4 w-4 text-rose-500" />
                      Wishlist
                    </Link>
                    <Link
                      to="/wallet"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-sky-50"
                    >
                      <Wallet className="h-4 w-4 text-emerald-600" />
                      Wallet
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-sky-50"
                    >
                      <ClipboardList className="h-4 w-4 text-sky-600" />
                      Orders
                    </Link>
                    {user.role_id === 1 ? (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-amber-800 hover:bg-amber-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Admin
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 border-t border-sky-50 px-4 py-2.5 text-left text-sm text-rose-700 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Log out
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 transition"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        <form onSubmit={handleSearch} className="border-t border-sky-50 pb-3 md:hidden" role="search">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search books…"
              className="w-full rounded-xl border border-sky-200 bg-sky-50/50 py-2.5 pl-10 pr-3 text-sm text-blue-950 placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200/80"
              aria-label="Search catalog"
            />
          </div>
        </form>
      </div>
    </nav>
  );
};

export default Navbar;

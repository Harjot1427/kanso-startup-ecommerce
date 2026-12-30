import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import useStoreConfig from '../../store/useStoreConfig';
import useWishlistStore from '../../store/useWishlistStore';
import { formatCurrency, getEffectivePrice, useDebounce } from '../../utils/helpers';

const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { settings, categories } = useStoreConfig();
  const { cart, openDrawer } = useCartStore();
  const wishlistCount = useWishlistStore((s) => s.products.length);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  const debouncedQuery = useDebounce(searchTerm, 300);
  const searchBoxRef = useRef(null);
  const userMenuRef = useRef(null);

  const cartItemCount = (cart?.items || []).reduce((acc, item) => acc + item.quantity, 0);
  const symbol = settings.currencySymbol || '₹';

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const runSearch = async () => {
      if (!debouncedQuery.trim()) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const { data } = await api.get('/products', {
          params: { search: debouncedQuery.trim(), limit: 5 },
        });
        if (!cancelled) {
          setSearchResults(data.products || []);
          setSearchOpen(true);
        }
      } catch {
        // Ignore transient search error
      } finally {
        if (!cancelled) setSearching(false);
      }
    };
    runSearch();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(`/shop?search=${encodeURIComponent(searchTerm.trim())}`);
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement Strip */}
      {settings.announcementText && (
        <div className="bg-ink text-cream text-xs py-2 px-4 text-center tracking-wide">
          {settings.announcementText}
        </div>
      )}

      {/* Main Nav */}
      <div className="bg-cream/95 backdrop-blur-md border-b border-sand/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-20 flex items-center justify-between gap-4">
          {/* Mobile menu toggle + Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-ink hover:bg-linen"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              {settings.logo?.url ? (
                <img
                  src={settings.logo.url}
                  alt={settings.storeName}
                  className="h-8 w-auto object-contain"
                />
              ) : (
                <span className="w-8 h-8 rounded-full bg-ink text-cream flex items-center justify-center font-serif text-base">
                  {(settings.storeName || 'K').charAt(0)}
                </span>
              )}
              <span className="font-serif text-xl sm:text-2xl font-medium tracking-tight text-ink">
                {settings.storeName || 'Kanso Studio'}
              </span>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-ink/85">
            <Link to="/shop" className="hover:text-terracotta transition-colors">
              Shop All
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setCatMenuOpen(true)}
              onMouseLeave={() => setCatMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1 hover:text-terracotta transition-colors py-2"
              >
                <span>Categories</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              <AnimatePresence>
                {catMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute left-0 top-full w-64 rounded-2xl bg-white border border-sand shadow-soft p-2 z-50"
                  >
                    {categories.map((cat) => (
                      <Link
                        key={cat._id}
                        to={`/shop?category=${cat.slug}`}
                        onClick={() => setCatMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-linen transition-colors"
                      >
                        <span className="text-sm font-medium text-ink">{cat.name}</span>
                        <span className="text-xs text-muted">{cat.productCount || 0}</span>
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link to="/shop?sort=popular" className="hover:text-terracotta transition-colors">
              Best Sellers
            </Link>
            <Link to="/about" className="hover:text-terracotta transition-colors">
              Our Story
            </Link>
            <Link to="/contact" className="hover:text-terracotta transition-colors">
              Contact
            </Link>
          </nav>

          {/* Search Bar (Desktop) */}
          <div ref={searchBoxRef} className="hidden md:block relative flex-1 max-w-xs lg:max-w-sm">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                placeholder="Search ceramics, linen, desk..."
                className="w-full pl-10 pr-8 py-2 rounded-full bg-white border border-sand text-sm text-ink placeholder:text-muted/80 focus:outline-none focus:border-terracotta transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSearchResults([]);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {searchOpen && searchTerm.trim() && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-sand shadow-soft overflow-hidden z-50">
                {searching ? (
                  <div className="p-4 text-xs text-muted">Searching catalog...</div>
                ) : searchResults.length === 0 ? (
                  <div className="p-4 text-xs text-muted">
                    No matching products for "{searchTerm}"
                  </div>
                ) : (
                  <div className="divide-y divide-sand/50">
                    {searchResults.map((p) => (
                      <Link
                        key={p._id}
                        to={`/product/${p.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 p-3 hover:bg-linen/70 transition-colors"
                      >
                        <img
                          src={p.images?.[0]?.url}
                          alt={p.name}
                          className="w-10 h-12 rounded-lg object-cover bg-linen shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-ink truncate">{p.name}</p>
                          <p className="text-xs text-terracotta font-semibold">
                            {formatCurrency(getEffectivePrice(p), symbol)}
                          </p>
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full py-2.5 text-xs font-medium text-center text-ink bg-linen/60 hover:bg-linen"
                    >
                      View all results for "{searchTerm}"
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-terracotta/10 text-terracotta text-xs font-semibold hover:bg-terracotta hover:text-white transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}

            <Link
              to="/account?tab=wishlist"
              aria-label="Wishlist"
              className="relative p-2 rounded-full text-ink hover:bg-linen transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta text-white text-[10px] font-semibold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Account Dropdown */}
            <div ref={userMenuRef} className="relative">
              {user ? (
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  aria-label="Account menu"
                  className="flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-full hover:bg-linen transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-ink text-cream text-xs font-semibold flex items-center justify-center">
                    {user.name?.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden xl:inline text-sm font-medium text-ink max-w-[100px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                </button>
              ) : (
                <Link
                  to="/login"
                  aria-label="Sign in"
                  className="inline-flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-2 rounded-full text-ink hover:bg-linen transition-colors text-sm font-medium"
                >
                  <UserIcon className="w-5 h-5" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}

              {userMenuOpen && user && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-sand shadow-soft py-2 z-50">
                  <div className="px-4 py-2 border-b border-sand/60">
                    <p className="text-sm font-semibold text-ink truncate">{user.name}</p>
                    <p className="text-xs text-muted truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/account"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-ink hover:bg-linen transition-colors"
                  >
                    My Profile &amp; Orders
                  </Link>
                  <Link
                    to="/account?tab=wishlist"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-ink hover:bg-linen transition-colors"
                  >
                    Saved Wishlist
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm font-medium text-terracotta hover:bg-linen transition-colors"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open shopping bag"
              className="relative p-2 rounded-full text-ink hover:bg-linen transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-ink text-cream text-[10px] font-semibold flex items-center justify-center">
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 lg:hidden bg-ink/40"
          />
        )}
        {mobileMenuOpen && (
          <motion.div
            key="mobile-nav-drawer"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed top-0 left-0 bottom-0 z-50 lg:hidden w-80 max-w-[85vw] bg-cream p-6 flex flex-col overflow-y-auto shadow-2xl"
          >
              <div className="flex items-center justify-between mb-6">
                <span className="font-serif text-xl font-medium text-ink">
                  {settings.storeName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-full hover:bg-linen"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="relative mb-6">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-sand text-sm"
                />
              </form>

              <div className="space-y-1">
                <Link
                  to="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 text-base font-medium text-ink hover:text-terracotta"
                >
                  Shop All Products
                </Link>
                <div className="pt-2 pb-1 text-xs font-semibold uppercase tracking-wider text-muted">
                  Categories
                </div>
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/shop?category=${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 pl-2 text-sm text-ink/85 hover:text-terracotta"
                  >
                    {cat.name}
                  </Link>
                ))}
                <div className="pt-3 border-t border-sand mt-3 space-y-1">
                  <Link
                    to="/about"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-sm text-ink"
                  >
                    About Us
                  </Link>
                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-sm text-ink"
                  >
                    Contact &amp; Support
                  </Link>
                  <Link
                    to="/faq"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-sm text-ink"
                  >
                    FAQs
                  </Link>
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block py-2 text-sm font-semibold text-terracotta"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                </div>
              </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;

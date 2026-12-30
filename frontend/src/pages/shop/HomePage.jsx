import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';
import ProductCard from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';
import { formatCurrency, useDocumentTitle } from '../../utils/helpers';

const HomePage = () => {
  const { settings, banners, testimonials, categories } = useStoreConfig();
  useDocumentTitle(
    `${settings.storeName || 'Kanso Studio'} — Curated Lifestyle & Everyday Objects`,
    settings.tagline
  );

  const [heroIndex, setHeroIndex] = useState(0);
  const [featured, setFeatured] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [promos, setPromos] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [copiedCode, setCopiedCode] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const heroBanners = banners.filter((b) => b.placement === 'hero');
  const promoBanners = banners.filter((b) => b.placement === 'promo');
  const symbol = settings.currencySymbol || '₹';

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      setLoadingProducts(true);
      try {
        const [featRes, newRes, bestRes, promoRes] = await Promise.all([
          api.get('/products', { params: { featured: 'true', limit: 4 } }),
          api.get('/products', { params: { sort: 'newest', limit: 4 } }),
          api.get('/products', { params: { sort: 'popular', limit: 4 } }),
          api.get('/coupons/promos'),
        ]);
        if (!active) return;
        setFeatured(featRes.data.products || []);
        setNewArrivals(newRes.data.products || []);
        setBestSellers(bestRes.data.products || []);
        setPromos(promoRes.data.coupons || []);
      } catch {
        // Handled cleanly with empty fallback
      } finally {
        if (active) setLoadingProducts(false);
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (heroBanners.length <= 1) return undefined;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroBanners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroBanners.length]);

  const handleCopyCoupon = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Coupon ${code} copied`);
      setTimeout(() => setCopiedCode(''), 2500);
    } catch {
      toast.success(`Use code ${code} at checkout`);
    }
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const { data } = await api.post('/store/newsletter', { email: newsletterEmail });
      toast.success(data.message);
      setNewsletterEmail('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubscribing(false);
    }
  };

  const activeBanner = heroBanners[heroIndex] || {
    title: 'Objects Made for Quiet Mornings',
    subtitle:
      'Small-batch stoneware ceramics, breathable organic linen, and solid walnut studio essentials.',
    badgeText: 'CURATED COLLECTION',
    image: {
      url: 'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=1600&q=85',
    },
    ctaText: 'Explore Collection',
    ctaLink: '/shop',
  };

  return (
    <div className="space-y-20 pb-8">
      {/* HERO CAROUSEL */}
      <section className="relative overflow-hidden bg-linen border-b border-sand/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={`hero-text-${heroIndex}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4 }}
                className="lg:col-span-6 space-y-6"
              >
                {activeBanner.badgeText && (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-sand text-[11px] font-semibold uppercase tracking-widest text-terracotta">
                    <Sparkles className="w-3.5 h-3.5" />
                    {activeBanner.badgeText}
                  </span>
                )}
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-ink leading-[1.1]">
                  {activeBanner.title}
                </h1>
                <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
                  {activeBanner.subtitle}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    to={activeBanner.ctaLink || '/shop'}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors shadow-sm"
                  >
                    <span>{activeBanner.ctaText || 'Shop Now'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/about"
                    className="inline-flex items-center px-6 py-3.5 rounded-full border border-ink/25 text-ink text-sm font-medium hover:border-ink transition-colors"
                  >
                    Our Craft Ethos
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="lg:col-span-6 relative">
              <div className="relative aspect-[4/3] sm:aspect-[5/4] rounded-3xl overflow-hidden shadow-soft border border-sand/60 bg-white">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={`hero-img-${heroIndex}`}
                    src={activeBanner.image?.url}
                    alt={activeBanner.title}
                    initial={{ opacity: 0.4, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.4 }}
                    transition={{ duration: 0.6 }}
                    className="w-full h-full object-cover"
                  />
                </AnimatePresence>

                {heroBanners.length > 1 && (
                  <div className="absolute bottom-4 right-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIndex((i) => (i - 1 + heroBanners.length) % heroBanners.length)
                      }
                      aria-label="Previous slide"
                      className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-ink flex items-center justify-center shadow-sm"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroIndex((i) => (i + 1) % heroBanners.length)}
                      aria-label="Next slide"
                      className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-ink flex items-center justify-center shadow-sm"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {heroBanners.length > 1 && (
                <div className="flex justify-center gap-2 mt-4">
                  {heroBanners.map((b, idx) => (
                    <button
                      key={b._id || idx}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === heroIndex ? 'w-7 bg-terracotta' : 'w-2 bg-sand'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* VALUE PROPS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Truck,
              title: `Free Shipping ${formatCurrency(settings.freeShippingThreshold, symbol)}+`,
              desc: 'Insured doorstep delivery across India',
            },
            {
              icon: ShieldCheck,
              title: 'Secure Checkout',
              desc: 'Razorpay UPI/Cards & Cash on Delivery',
            },
            {
              icon: RotateCcw,
              title: '14-Day Easy Returns',
              desc: 'Hassle-free exchanges on unused items',
            },
            {
              icon: Sparkles,
              title: 'Small-Batch Craft',
              desc: 'Ethically sourced natural materials',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-sand/70 shadow-card"
            >
              <div className="w-10 h-10 rounded-xl bg-linen text-terracotta flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-sans text-sm font-semibold text-ink">{item.title}</h3>
                <p className="text-xs text-muted mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED CATEGORIES */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
                Browse by Department
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
                Featured Categories
              </h2>
            </div>
            <Link
              to="/shop"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-terracotta"
            >
              <span>View all</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {categories.slice(0, 5).map((cat) => (
              <Link
                key={cat._id}
                to={`/shop?category=${cat.slug}`}
                className="group relative rounded-2xl overflow-hidden bg-white border border-sand/70 shadow-card hover:shadow-soft transition-all"
              >
                <div className="aspect-[4/5] overflow-hidden bg-linen">
                  <img
                    src={cat.image?.url}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent" />
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                  <h3 className="font-serif text-lg font-medium leading-tight">{cat.name}</h3>
                  <p className="text-xs text-white/80 mt-0.5">{cat.productCount || 0} pieces</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FEATURED PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
              Studio Highlights
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
              Featured Objects
            </h2>
          </div>
          <Link
            to="/shop?featured=true"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-terracotta"
          >
            <span>Explore featured</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loadingProducts
            ? [1, 2, 3, 4].map((i) => <ProductCardSkeleton key={i} />)
            : featured.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* SPECIAL OFFERS & COUPONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-ink text-cream">
          {promoBanners[0]?.image?.url && (
            <img
              src={promoBanners[0].image.url}
              alt={promoBanners[0].title}
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="relative z-10 p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-terracotta text-white text-[11px] font-semibold uppercase tracking-widest">
                {promoBanners[0]?.badgeText || 'Special Offers'}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-white">
                {promoBanners[0]?.title || 'Seasonal Curated Offers & Studio Codes'}
              </h2>
              <p className="text-cream/80 text-sm sm:text-base max-w-xl">
                {promoBanners[0]?.subtitle ||
                  'Apply one of our active studio discount codes directly in your bag or at checkout.'}
              </p>
              <div className="pt-2">
                <Link
                  to={promoBanners[0]?.ctaLink || '/shop?onSale=true'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-cream text-ink text-sm font-semibold hover:bg-terracotta hover:text-white transition-colors"
                >
                  <span>{promoBanners[0]?.ctaText || 'Shop Offers'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {promos.length > 0 && (
              <div className="lg:col-span-5 space-y-3">
                {promos.slice(0, 3).map((coupon) => (
                  <div
                    key={coupon._id}
                    className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15"
                  >
                    <div>
                      <span className="font-mono text-sm font-bold tracking-wider text-white">
                        {coupon.code}
                      </span>
                      <p className="text-xs text-cream/75 mt-0.5">{coupon.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCoupon(coupon.code)}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-ink text-xs font-semibold hover:bg-terracotta hover:text-white transition-colors"
                    >
                      {copiedCode === coupon.code ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
              Fresh from Artisans
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/shop?sort=newest"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-terracotta"
          >
            <span>See all new</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loadingProducts
            ? [1, 2, 3, 4].map((i) => <ProductCardSkeleton key={i} />)
            : newArrivals.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
              Most Loved
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
              Best-Selling Products
            </h2>
          </div>
          <Link
            to="/shop?sort=popular"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-terracotta"
          >
            <span>Shop best sellers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loadingProducts
            ? [1, 2, 3, 4].map((i) => <ProductCardSkeleton key={i} />)
            : bestSellers.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* CUSTOMER TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="bg-linen/80 border-y border-sand/70 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
                Community Notes
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
                Loved in Everyday Homes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.slice(0, 3).map((review) => (
                <div
                  key={review._id}
                  className="p-6 rounded-2xl bg-white border border-sand/80 shadow-card flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 text-amber-400 mb-3">
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    {review.title && (
                      <h4 className="font-serif text-lg font-medium text-ink mb-2">
                        "{review.title}"
                      </h4>
                    )}
                    <p className="text-sm text-muted leading-relaxed">{review.comment}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-sand/60 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-ink">
                        {review.user?.name || 'Verified Buyer'}
                      </p>
                      {review.product?.name && (
                        <Link
                          to={`/product/${review.product.slug}`}
                          className="text-terracotta hover:underline"
                        >
                          {review.product.name}
                        </Link>
                      )}
                    </div>
                    {review.isVerifiedPurchase && (
                      <span className="px-2.5 py-0.5 rounded-full bg-sage-light text-sage font-medium">
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* NEWSLETTER */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-white border border-sand shadow-card text-center space-y-4">
          <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
            Studio Journal
          </span>
          <h2 className="font-serif text-3xl font-medium text-ink">
            Receive Early Access &amp; Craft Notes
          </h2>
          <p className="text-sm text-muted max-w-md mx-auto">
            Join our monthly letter for small-batch product drops, care guides, and subscriber-only
            offers. No clutter, ever.
          </p>
          <form
            onSubmit={handleNewsletter}
            className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto pt-2"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-5 py-3 rounded-full bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="px-7 py-3 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors disabled:opacity-60"
            >
              {subscribing ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};

export default HomePage;

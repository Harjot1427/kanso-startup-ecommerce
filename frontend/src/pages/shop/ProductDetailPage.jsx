import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  Zap,
  ZoomIn,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import useStoreConfig from '../../store/useStoreConfig';
import useWishlistStore from '../../store/useWishlistStore';
import ProductCard from '../../components/product/ProductCard';
import { EmptyState, ProductDetailSkeleton } from '../../components/common/Skeletons';
import {
  formatCurrency,
  formatDate,
  getDiscountPercent,
  getEffectivePrice,
  useDocumentTitle,
} from '../../utils/helpers';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addItem } = useCartStore();
  const { isWishlisted, toggleWishlist } = useWishlistStore();
  const { settings } = useStoreConfig();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeImage, setActiveImage] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [zoomed, setZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const symbol = settings.currencySymbol || '₹';

  const loadProduct = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products/${slug}`);
      const p = data.product;
      setProduct(p);
      setReviews(data.reviews || []);
      setRelatedProducts(data.relatedProducts || []);
      setActiveImage(0);
      setQuantity(1);
      setSelectedSize(p.variants?.sizes?.[0] || '');
      setSelectedColor(p.variants?.colors?.[0]?.name || '');
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useDocumentTitle(
    product ? `${product.name} — ${settings.storeName}` : `Product — ${settings.storeName}`,
    product?.shortDescription || product?.description?.slice(0, 150)
  );

  if (loading) return <ProductDetailSkeleton />;

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title="Product not found"
          description="This item may have been archived or moved to a different collection."
          actionLabel="Return to Shop"
          actionTo="/shop"
        />
      </div>
    );
  }

  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const wishlisted = isWishlisted(product._id);
  const outOfStock = product.stock <= 0;
  const images =
    product.images?.length > 0
      ? product.images
      : [{ url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80', alt: product.name }];

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  const handleAddToCart = async () => {
    if (outOfStock) return;
    setAdding(true);
    try {
      await addItem(product, quantity, selectedSize, selectedColor, true);
      toast.success(`Added ${quantity} × "${product.name}" to your bag`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    if (!user) {
      toast('Please sign in to proceed with express checkout');
      navigate(`/login?redirect=${encodeURIComponent(`/product/${product.slug}`)}`);
      return;
    }
    navigate('/checkout', {
      state: {
        buyNowItem: {
          product,
          quantity,
          size: selectedSize,
          color: selectedColor,
        },
      },
    });
  };

  const handleWishlist = async () => {
    if (!user) {
      toast('Sign in to save items to your wishlist');
      navigate(`/login?redirect=${encodeURIComponent(`/product/${product.slug}`)}`);
      return;
    }
    try {
      const res = await toggleWishlist(product._id);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post(`/products/${product.slug}/reviews`, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      toast.success('Thank you! Your review has been published.');
      setReviewTitle('');
      setReviewComment('');
      await loadProduct();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await api.delete(`/products/reviews/${reviewId}`);
      toast.success('Review deleted');
      await loadProduct();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-16">
      {/* Breadcrumb */}
      <nav className="text-xs text-muted flex items-center gap-2">
        <Link to="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        {product.category && (
          <>
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-ink">
              {product.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-ink font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Image Gallery with Interactive Zoom */}
        <div className="lg:col-span-6 space-y-4">
          <div
            onMouseEnter={() => setZoomed(true)}
            onMouseLeave={() => setZoomed(false)}
            onMouseMove={handleMouseMove}
            onClick={() => setLightboxOpen(true)}
            className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-linen border border-sand/80 cursor-zoom-in group"
          >
            <img
              src={images[activeImage]?.url}
              alt={images[activeImage]?.alt || product.name}
              style={{
                transformOrigin: zoomOrigin,
                transform: zoomed ? 'scale(1.65)' : 'scale(1)',
              }}
              className="w-full h-full object-cover transition-transform duration-200"
            />
            <span className="absolute bottom-4 right-4 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-sm text-xs font-medium text-ink inline-flex items-center gap-1.5 shadow-sm">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Hover or click to zoom</span>
            </span>
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-square rounded-2xl overflow-hidden border-2 transition-all ${
                    idx === activeImage
                      ? 'border-terracotta shadow-sm'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.alt || `${product.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2">
            {product.category && (
              <Link
                to={`/shop?category=${product.category.slug}`}
                className="text-xs font-semibold uppercase tracking-widest text-terracotta hover:underline"
              >
                {product.category.name}
              </Link>
            )}
            {product.sku && <span className="text-xs text-muted">SKU: {product.sku}</span>}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink leading-tight">
            {product.name}
          </h1>

          {/* Rating & Stock */}
          <div className="flex flex-wrap items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5 text-sm">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-ink">
                {product.ratingsAverage ? product.ratingsAverage.toFixed(1) : 'New'}
              </span>
              <span className="text-muted">({product.ratingsCount || 0} reviews)</span>
            </div>
            <span className="text-sand">|</span>
            {outOfStock ? (
              <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 text-xs font-semibold">
                Out of Stock
              </span>
            ) : product.stock <= (product.lowStockThreshold || 5) ? (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold">
                Only {product.stock} left in stock
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-sage-light text-sage text-xs font-semibold">
                In Stock ({product.stock} available)
              </span>
            )}
          </div>

          {/* Pricing */}
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-semibold text-ink">
              {formatCurrency(effectivePrice, symbol)}
            </span>
            {discountPct > 0 && (
              <>
                <span className="text-lg text-muted line-through">
                  {formatCurrency(product.price, symbol)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-terracotta-light text-terracotta text-xs font-semibold">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-muted mt-1">Inclusive of all taxes</p>

          <p className="mt-5 text-sm sm:text-base text-ink/85 leading-relaxed">
            {product.description}
          </p>

          {/* Variants: Colors */}
          {product.variants?.colors?.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
                Color: <span className="text-ink">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-medium transition-all ${
                      selectedColor === c.name
                        ? 'border-ink bg-white ring-1 ring-ink'
                        : 'border-sand bg-white/60 hover:border-ink/40'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15"
                      style={{ backgroundColor: c.hex || '#1C1917' }}
                    />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Variants: Sizes */}
          {product.variants?.sizes?.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
                Size / Option: <span className="text-ink">{selectedSize}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-4 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      selectedSize === sz
                        ? 'bg-ink text-cream border-ink'
                        : 'bg-white text-ink border-sand hover:border-ink'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Actions */}
          <div className="mt-7 pt-6 border-t border-sand space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center border border-sand rounded-full bg-white px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || outOfStock}
                  className="p-2 text-ink hover:text-terracotta disabled:opacity-30"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock || outOfStock}
                  className="p-2 text-ink hover:text-terracotta disabled:opacity-30"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={outOfStock || adding}
                className="flex-1 min-w-[180px] py-3.5 px-6 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{outOfStock ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Bag'}</span>
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                aria-label="Toggle wishlist"
                className={`p-3.5 rounded-full border transition-colors ${
                  wishlisted
                    ? 'bg-terracotta-light border-terracotta text-terracotta'
                    : 'bg-white border-sand text-ink hover:border-ink'
                }`}
              >
                <Heart className={`w-5 h-5 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={outOfStock}
              className="w-full py-3.5 px-6 rounded-full border-2 border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-cream transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Zap className="w-4 h-4" />
              <span>Buy Now — Express Checkout</span>
            </button>
          </div>

          {/* Highlights */}
          {product.highlights?.length > 0 && (
            <div className="mt-7 p-5 rounded-2xl bg-linen/70 border border-sand/60 space-y-2">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted">
                Craft &amp; Material Details
              </h3>
              <ul className="space-y-2">
                {product.highlights.map((hl, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-sm text-ink">
                    <Check className="w-4 h-4 text-sage shrink-0" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <section className="pt-10 border-t border-sand grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-4">
          <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
            Verified Feedback
          </span>
          <h2 className="font-serif text-3xl font-medium text-ink">Customer Reviews</h2>
          <div className="flex items-center gap-3">
            <span className="text-4xl font-semibold text-ink">
              {product.ratingsAverage ? product.ratingsAverage.toFixed(1) : '—'}
            </span>
            <div>
              <div className="flex items-center gap-1 text-amber-400">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      s <= Math.round(product.ratingsAverage || 0) ? 'fill-current' : 'text-sand'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-muted mt-0.5">
                Based on {product.ratingsCount || 0} review(s)
              </p>
            </div>
          </div>

          {user ? (
            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 p-6 rounded-2xl bg-white border border-sand space-y-4"
            >
              <h3 className="font-serif text-lg font-medium text-ink">Write a Review</h3>
              <div>
                <label className="block text-xs font-medium text-muted mb-1.5">Your Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-sand'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (optional)"
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
              />
              <textarea
                rows={3}
                required
                minLength={5}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share how this piece fits into your space or routine..."
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-6 py-2.5 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          ) : (
            <div className="p-5 rounded-2xl bg-linen/70 border border-sand text-sm text-muted">
              <Link to={`/login?redirect=/product/${product.slug}`} className="text-terracotta font-medium underline">
                Sign in
              </Link>{' '}
              to leave a review for this item.
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              description="Be the first customer to share your thoughts on this product."
            />
          ) : (
            reviews.map((rev) => (
              <div
                key={rev._id}
                className="p-6 rounded-2xl bg-white border border-sand/80 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    {rev.title && (
                      <h4 className="font-medium text-ink text-base mt-1">{rev.title}</h4>
                    )}
                  </div>
                  {user && String(rev.user?._id) === String(user._id) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev._id)}
                      className="text-muted hover:text-red-600 p-1"
                      title="Delete review"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <p className="text-sm text-ink/85 leading-relaxed">{rev.comment}</p>
                <div className="pt-2 flex items-center gap-3 text-xs text-muted">
                  <span className="font-semibold text-ink">{rev.user?.name || 'Customer'}</span>
                  <span>·</span>
                  <span>{formatDate(rev.createdAt)}</span>
                  {rev.isVerifiedPurchase && (
                    <span className="px-2 py-0.5 rounded-full bg-sage-light text-sage font-medium">
                      Verified Buyer
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="pt-10 border-t border-sand">
          <h2 className="font-serif text-3xl font-medium text-ink mb-6">
            Complementary Pieces
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-ink/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-6 right-6 p-2.5 rounded-full bg-white text-ink"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={images[activeImage]?.url}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
};

export default ProductDetailPage;

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import useWishlistStore from '../../store/useWishlistStore';
import useStoreConfig from '../../store/useStoreConfig';
import { formatCurrency, getDiscountPercent, getEffectivePrice } from '../../utils/helpers';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addItem } = useCartStore();
  const { isWishlisted, toggleWishlist } = useWishlistStore();
  const symbol = useStoreConfig((s) => s.settings.currencySymbol || '₹');
  const [adding, setAdding] = useState(false);

  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const wishlisted = isWishlisted(product._id);
  const outOfStock = product.stock <= 0;
  const primaryImage = product.images?.[0]?.url || 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80';

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || adding) return;

    setAdding(true);
    try {
      const defaultSize = product.variants?.sizes?.[0] || '';
      const defaultColor = product.variants?.colors?.[0]?.name || '';
      await addItem(product, 1, defaultSize, defaultColor, true);
      toast.success(`Added "${product.name}" to cart`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.35 }}
      className="group relative flex flex-col rounded-2xl bg-white border border-sand/70 overflow-hidden shadow-card hover:shadow-soft transition-all duration-300"
    >
      <Link to={`/product/${product.slug}`} className="relative aspect-[4/5] bg-linen overflow-hidden block">
        <img
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {discountPct > 0 && !outOfStock && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide bg-terracotta text-white shadow-sm">
              -{discountPct}%
            </span>
          )}
          {product.isFeatured && !outOfStock && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-white/90 text-ink backdrop-blur-sm">
              Featured
            </span>
          )}
          {outOfStock && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-ink/85 text-white">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${
            wishlisted
              ? 'bg-terracotta text-white shadow-sm'
              : 'bg-white/85 text-ink hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </Link>

      <div className="p-4 flex flex-col flex-1">
        {product.category?.name && (
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted mb-1">
            {product.category.name}
          </span>
        )}
        <Link
          to={`/product/${product.slug}`}
          className="font-medium text-ink text-[15px] leading-snug hover:text-terracotta transition-colors line-clamp-2"
        >
          {product.name}
        </Link>

        {/* Ratings */}
        <div className="flex items-center gap-1.5 mt-1.5 text-xs text-muted">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span className="font-medium text-ink">
            {product.ratingsAverage ? product.ratingsAverage.toFixed(1) : 'New'}
          </span>
          {product.ratingsCount > 0 && <span>({product.ratingsCount})</span>}
        </div>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-ink">
              {formatCurrency(effectivePrice, symbol)}
            </span>
            {discountPct > 0 && (
              <span className="text-xs text-muted line-through">
                {formatCurrency(product.price, symbol)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock || adding}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-colors ${
              outOfStock
                ? 'bg-linen text-muted cursor-not-allowed'
                : 'bg-ink text-cream hover:bg-terracotta'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{outOfStock ? 'Out of Stock' : adding ? 'Adding...' : 'Add'}</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;

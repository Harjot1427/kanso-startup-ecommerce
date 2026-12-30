import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import useStoreConfig from '../../store/useStoreConfig';
import { formatCurrency } from '../../utils/helpers';

const CartDrawer = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuthStore();
  const { cart, isDrawerOpen, closeDrawer, updateQuantity, removeItem } = useCartStore();
  const symbol = useStoreConfig((s) => s.settings.currencySymbol || '₹');
  const { items = [], pricing = {} } = cart;

  useEffect(() => {
    closeDrawer();
  }, [pathname, closeDrawer]);

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  const progressPct = pricing.freeShippingThreshold
    ? Math.min(
        100,
        Math.round(
          ((pricing.itemsSubtotal - (pricing.couponDiscount || 0)) /
            pricing.freeShippingThreshold) *
            100
        )
      )
    : 100;

  const handleQty = async (itemId, nextQty) => {
    try {
      await updateQuantity(itemId, nextQty);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleGoTo = (path) => {
    closeDrawer();
    if (path === '/checkout' && !user) {
      toast('Please sign in to complete checkout');
      navigate('/login?redirect=/checkout');
      return;
    }
    navigate(path);
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <motion.div
          key="cart-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={closeDrawer}
          className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px]"
        />
      )}

      {isDrawerOpen && (
        <motion.aside
          key="cart-drawer-panel"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 320 }}
          className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-cream shadow-2xl flex flex-col border-l border-sand"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-sand flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-terracotta" />
              <h2 className="font-serif text-lg font-medium text-ink">
                Your Bag ({items.reduce((s, i) => s + i.quantity, 0)})
              </h2>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close cart drawer"
              className="p-2 rounded-full border border-sand/80 hover:bg-linen text-ink transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free shipping banner */}
          {items.length > 0 && (
            <div className="px-6 py-3 bg-linen/70 border-b border-sand/60">
              <p className="text-xs text-ink mb-1.5">
                {pricing.amountToFreeShipping > 0 ? (
                  <>
                    Add{' '}
                    <span className="font-semibold text-terracotta">
                      {formatCurrency(pricing.amountToFreeShipping, symbol)}
                    </span>{' '}
                    more for complimentary shipping
                  </>
                ) : (
                  <span className="font-medium text-sage">
                    You have unlocked complimentary shipping!
                  </span>
                )}
              </p>
              <div className="h-1.5 rounded-full bg-sand overflow-hidden">
                <div
                  className="h-full bg-sage transition-all duration-300"
                  style={{ width: `${Math.max(6, progressPct)}%` }}
                />
              </div>
            </div>
          )}

          {/* Items */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-2xl bg-linen flex items-center justify-center text-muted mb-4">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h3 className="font-serif text-xl text-ink mb-1">Your bag is empty</h3>
                <p className="text-sm text-muted mb-6 max-w-xs">
                  Explore handcrafted ceramics, organic textiles, and studio essentials.
                </p>
                <button
                  type="button"
                  onClick={() => handleGoTo('/shop')}
                  className="px-6 py-2.5 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors"
                >
                  Browse Collection
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item._id}
                  className="flex gap-4 p-3 rounded-xl bg-white border border-sand/70"
                >
                  <Link
                    to={`/product/${item.product.slug}`}
                    onClick={closeDrawer}
                    className="w-20 h-24 rounded-lg bg-linen overflow-hidden shrink-0"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex justify-between gap-2">
                      <Link
                        to={`/product/${item.product.slug}`}
                        onClick={closeDrawer}
                        className="text-sm font-medium text-ink hover:text-terracotta line-clamp-1"
                      >
                        {item.product.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item._id)}
                        aria-label="Remove item"
                        className="text-muted hover:text-red-600 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {(item.size || item.color) && (
                      <p className="text-xs text-muted mt-0.5">
                        {[item.size, item.color].filter(Boolean).join(' · ')}
                      </p>
                    )}

                    <div className="mt-auto pt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-sand rounded-full bg-cream">
                        <button
                          type="button"
                          onClick={() => handleQty(item._id, item.quantity - 1)}
                          className="p-1.5 text-ink hover:text-terracotta"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleQty(item._id, item.quantity + 1)}
                          disabled={item.quantity >= item.maxAllowed}
                          className="p-1.5 text-ink hover:text-terracotta disabled:opacity-30"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-ink">
                        {formatCurrency(item.lineTotal, symbol)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {items.length > 0 && (
            <div className="p-6 bg-white border-t border-sand space-y-3">
              <div className="flex justify-between text-sm text-muted">
                <span>Subtotal</span>
                <span className="font-medium text-ink">
                  {formatCurrency(pricing.itemsSubtotal, symbol)}
                </span>
              </div>
              {pricing.couponDiscount > 0 && (
                <div className="flex justify-between text-sm text-sage">
                  <span>Coupon ({cart.couponCode})</span>
                  <span>-{formatCurrency(pricing.couponDiscount, symbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-muted">
                <span>Shipping</span>
                <span>
                  {pricing.shippingCharge === 0
                    ? 'Free'
                    : formatCurrency(pricing.shippingCharge, symbol)}
                </span>
              </div>
              <div className="pt-2 border-t border-sand/60 flex justify-between text-base font-semibold text-ink">
                <span>Estimated Total</span>
                <span>{formatCurrency(pricing.totalAmount, symbol)}</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleGoTo('/cart')}
                  className="py-3 px-4 rounded-full border border-ink text-center text-sm font-medium text-ink hover:bg-linen transition-colors"
                >
                  View Bag
                </button>
                <button
                  type="button"
                  onClick={() => handleGoTo('/checkout')}
                  className="py-3 px-4 rounded-full bg-ink text-cream text-center text-sm font-medium hover:bg-terracotta transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <span>Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

export default CartDrawer;

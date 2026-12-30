import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import useStoreConfig from '../../store/useStoreConfig';
import { EmptyState } from '../../components/common/Skeletons';
import { formatCurrency, useDocumentTitle } from '../../utils/helpers';

const CartPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { cart, updateQuantity, removeItem, applyCoupon, removeCoupon, clearCart } =
    useCartStore();
  const { settings } = useStoreConfig();
  useDocumentTitle(`Shopping Bag — ${settings.storeName || 'Kanso Studio'}`);

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const symbol = settings.currencySymbol || '₹';
  const { items = [], pricing = {}, couponCode = '', couponWarning = '' } = cart;

  const handleQty = async (itemId, nextQty) => {
    try {
      await updateQuantity(itemId, nextQty);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponInput.trim());
      toast.success(`Coupon "${couponInput.trim().toUpperCase()}" applied`);
      setCouponInput('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      await removeCoupon();
      toast.success('Coupon removed');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleProceedCheckout = () => {
    const invalidItem = items.find((i) => i.outOfStock || i.exceedsStock);
    if (invalidItem) {
      toast.error(`Please adjust quantity for "${invalidItem.product.name}" based on available stock.`);
      return;
    }
    if (!user) {
      toast('Please sign in or create an account to complete checkout');
      navigate('/login?redirect=/checkout');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex items-end justify-between border-b border-sand pb-6 mb-8">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
            Review Selection
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
            Shopping Bag
          </h1>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-muted hover:text-red-600 transition-colors"
          >
            Clear bag
          </button>
        )}
      </div>

      {couponWarning && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
          {couponWarning}
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping bag is empty"
          description="Looks like you haven't added any pieces yet. Explore our latest ceramics, organic linen, and studio goods."
          actionLabel="Explore Catalog"
          actionTo="/shop"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Items Column */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item._id}
                className="flex flex-col sm:flex-row gap-4 sm:items-center p-4 sm:p-5 rounded-2xl bg-white border border-sand/80 shadow-card"
              >
                <Link
                  to={`/product/${item.product.slug}`}
                  className="w-24 h-28 rounded-xl bg-linen overflow-hidden shrink-0"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 space-y-1">
                  {item.product.categoryName && (
                    <span className="text-[11px] uppercase tracking-wider text-muted">
                      {item.product.categoryName}
                    </span>
                  )}
                  <Link
                    to={`/product/${item.product.slug}`}
                    className="block font-medium text-base text-ink hover:text-terracotta truncate"
                  >
                    {item.product.name}
                  </Link>

                  {(item.size || item.color) && (
                    <p className="text-xs text-muted">
                      {[item.size, item.color].filter(Boolean).join(' · ')}
                    </p>
                  )}

                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="text-sm font-semibold text-ink">
                      {formatCurrency(item.product.effectivePrice, symbol)}
                    </span>
                    {item.product.price > item.product.effectivePrice && (
                      <span className="text-xs text-muted line-through">
                        {formatCurrency(item.product.price, symbol)}
                      </span>
                    )}
                  </div>

                  {item.outOfStock && (
                    <p className="text-xs font-medium text-red-600">
                      Currently out of stock — please remove to proceed
                    </p>
                  )}
                  {!item.outOfStock && item.exceedsStock && (
                    <p className="text-xs font-medium text-amber-700">
                      Only {item.maxAllowed} unit(s) available — please reduce quantity
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 sm:pt-0">
                  <div className="inline-flex items-center border border-sand rounded-full bg-cream px-1">
                    <button
                      type="button"
                      onClick={() => handleQty(item._id, item.quantity - 1)}
                      className="p-2 text-ink hover:text-terracotta"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => handleQty(item._id, item.quantity + 1)}
                      disabled={item.quantity >= item.maxAllowed}
                      className="p-2 text-ink hover:text-terracotta disabled:opacity-30"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[80px]">
                    <p className="text-base font-semibold text-ink">
                      {formatCurrency(item.lineTotal, symbol)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item._id)}
                    aria-label="Remove item"
                    className="p-2 text-muted hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Column */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 p-6 rounded-3xl bg-white border border-sand shadow-card space-y-5">
              <h2 className="font-serif text-2xl font-medium text-ink">Order Summary</h2>

              {/* Coupon Box */}
              {couponCode ? (
                <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-sage-light border border-sage/25 text-sm">
                  <div className="flex items-center gap-2 text-sage font-medium">
                    <Tag className="w-4 h-4" />
                    <span>{couponCode} applied</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-muted hover:text-ink"
                    aria-label="Remove coupon"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code (e.g. WELCOME10)"
                    className="flex-1 px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm uppercase focus:outline-none focus:border-terracotta"
                  />
                  <button
                    type="submit"
                    disabled={applyingCoupon || !couponInput.trim()}
                    className="px-4 py-2.5 rounded-xl bg-ink text-cream text-xs font-semibold hover:bg-terracotta transition-colors disabled:opacity-50"
                  >
                    {applyingCoupon ? '...' : 'Apply'}
                  </button>
                </form>
              )}

              <div className="space-y-2.5 text-sm pt-2 border-t border-sand/70">
                <div className="flex justify-between text-muted">
                  <span>MRP Total</span>
                  <span>{formatCurrency(pricing.itemsOriginalTotal, symbol)}</span>
                </div>
                {pricing.productDiscount > 0 && (
                  <div className="flex justify-between text-sage">
                    <span>Product Savings</span>
                    <span>-{formatCurrency(pricing.productDiscount, symbol)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink font-medium">
                  <span>Subtotal</span>
                  <span>{formatCurrency(pricing.itemsSubtotal, symbol)}</span>
                </div>
                {pricing.couponDiscount > 0 && (
                  <div className="flex justify-between text-sage font-medium">
                    <span>Coupon ({couponCode})</span>
                    <span>-{formatCurrency(pricing.couponDiscount, symbol)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted">
                  <span>Shipping</span>
                  <span>
                    {pricing.shippingCharge === 0
                      ? 'FREE'
                      : formatCurrency(pricing.shippingCharge, symbol)}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-sand flex justify-between items-baseline">
                <span className="text-base font-semibold text-ink">Total</span>
                <span className="text-2xl font-semibold text-ink">
                  {formatCurrency(pricing.totalAmount, symbol)}
                </span>
              </div>

              {pricing.amountToFreeShipping > 0 && (
                <p className="text-xs text-muted">
                  Add {formatCurrency(pricing.amountToFreeShipping, symbol)} more to unlock free
                  express shipping.
                </p>
              )}

              <button
                type="button"
                onClick={handleProceedCheckout}
                className="w-full py-3.5 px-6 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;

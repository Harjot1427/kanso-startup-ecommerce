import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  RefreshCw,
  Smartphone,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import useStoreConfig from '../../store/useStoreConfig';
import { EmptyState } from '../../components/common/Skeletons';
import SandboxPaymentModal from '../../components/checkout/SandboxPaymentModal';
import { formatCurrency, getEffectivePrice, useDocumentTitle } from '../../utils/helpers';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, refreshUser } = useAuthStore();
  const { cart, fetchCart, applyCoupon, removeCoupon } = useCartStore();
  const { settings, capabilities } = useStoreConfig();
  useDocumentTitle(`Checkout — ${settings.storeName || 'Kanso Studio'}`);

  const buyNowItem = location.state?.buyNowItem || null;
  const symbol = settings.currencySymbol || '₹';

  const defaultAddr = useMemo(
    () => user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0] || null,
    [user]
  );

  const [shippingAddress, setShippingAddress] = useState({
    fullName: defaultAddr?.fullName || user?.name || '',
    email: user?.email || '',
    phone: defaultAddr?.phone || user?.phone || '',
    addressLine1: defaultAddr?.addressLine1 || '',
    addressLine2: defaultAddr?.addressLine2 || '',
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || '',
    postalCode: defaultAddr?.postalCode || '',
    country: defaultAddr?.country || 'India',
  });

  const onlinePaymentReady = Boolean(
    capabilities.razorpayEnabled || capabilities.sandboxAvailable
  );

  const [saveAddress, setSaveAddress] = useState(false);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(
    onlinePaymentReady ? 'upi' : settings.codEnabled ? 'cod' : 'upi'
  );

  useEffect(() => {
    if (!onlinePaymentReady && settings.codEnabled && paymentMethod !== 'cod') {
      setPaymentMethod('cod');
    }
  }, [onlinePaymentReady, settings.codEnabled, paymentMethod]);

  // Coupon state for express Buy Now or cart checkout
  const [couponInput, setCouponInput] = useState('');
  const [buyNowCoupon, setBuyNowCoupon] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [idempotencyKey] = useState(
    () => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  );

  // Failed or Sandbox Razorpay order state
  const [pendingOrder, setPendingOrder] = useState(null);
  const [pendingRazorpayOrder, setPendingRazorpayOrder] = useState(null);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    if (user && defaultAddr && !shippingAddress.addressLine1) {
      setShippingAddress((prev) => ({
        ...prev,
        fullName: defaultAddr.fullName || user.name,
        email: user.email,
        phone: defaultAddr.phone || user.phone || '',
        addressLine1: defaultAddr.addressLine1 || '',
        addressLine2: defaultAddr.addressLine2 || '',
        city: defaultAddr.city || '',
        state: defaultAddr.state || '',
        postalCode: defaultAddr.postalCode || '',
        country: defaultAddr.country || 'India',
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultAddr, user]);

  // Compute summary for either Buy Now or Cart
  const summary = useMemo(() => {
    if (buyNowItem) {
      const p = buyNowItem.product;
      const orig = Number(p.price) * buyNowItem.quantity;
      const sub = getEffectivePrice(p) * buyNowItem.quantity;
      const prodDisc = Math.max(0, orig - sub);
      let couponDiscount = 0;
      if (buyNowCoupon && sub >= (buyNowCoupon.minOrderValue || 0)) {
        if (buyNowCoupon.discountType === 'percentage') {
          couponDiscount = Math.round((sub * buyNowCoupon.discountValue) / 100);
          if (buyNowCoupon.maxDiscount) {
            couponDiscount = Math.min(couponDiscount, buyNowCoupon.maxDiscount);
          }
        } else {
          couponDiscount = buyNowCoupon.discountValue;
        }
        couponDiscount = Math.min(couponDiscount, sub);
      }
      const afterCoupon = Math.max(0, sub - couponDiscount);
      const shippingCharge =
        afterCoupon >= (settings.freeShippingThreshold ?? 1999)
          ? 0
          : Number(settings.shippingCharge ?? 99);
      return {
        items: [
          {
            _id: 'buy-now',
            product: {
              ...p,
              image: p.images?.[0]?.url || '',
              effectivePrice: getEffectivePrice(p),
            },
            quantity: buyNowItem.quantity,
            size: buyNowItem.size,
            color: buyNowItem.color,
            lineTotal: sub,
          },
        ],
        couponCode: buyNowCoupon?.code || '',
        pricing: {
          itemsOriginalTotal: orig,
          itemsSubtotal: sub,
          productDiscount: prodDisc,
          couponDiscount,
          shippingCharge,
          totalAmount: afterCoupon + shippingCharge,
        },
      };
    }

    return {
      items: cart.items || [],
      couponCode: cart.couponCode || '',
      pricing: cart.pricing || {},
    };
  }, [buyNowItem, buyNowCoupon, cart, settings]);

  const selectSavedAddress = (addr) => {
    setShippingAddress({
      fullName: addr.fullName,
      email: user?.email || shippingAddress.email,
      phone: addr.phone,
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2 || '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country || 'India',
    });
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    try {
      if (buyNowItem) {
        const { data } = await api.post('/coupons/validate', {
          code: couponInput.trim(),
          itemsSubtotal: summary.pricing.itemsSubtotal,
        });
        setBuyNowCoupon(data.coupon);
        toast.success(`Coupon "${data.coupon.code}" applied`);
      } else {
        await applyCoupon(couponInput.trim());
        toast.success(`Coupon "${couponInput.trim().toUpperCase()}" applied`);
      }
      setCouponInput('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveCoupon = async () => {
    if (buyNowItem) {
      setBuyNowCoupon(null);
    } else {
      await removeCoupon();
    }
    toast.success('Coupon removed');
  };

  const launchRazorpayCheckout = (order, razorpayOrder, razorpayKeyId) => {
    if (!window.Razorpay) {
      setPaymentError(
        'Razorpay checkout script failed to load. Please refresh the page and retry payment.'
      );
      return;
    }

    const options = {
      key: razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency || 'INR',
      name: settings.storeName || 'Kanso Studio',
      description: `Order ${order.orderNumber}`,
      order_id: razorpayOrder.id,
      prefill: {
        name: shippingAddress.fullName,
        email: shippingAddress.email,
        contact: shippingAddress.phone,
      },
      theme: { color: '#B4533C' },
      handler: async (response) => {
        try {
          const { data } = await api.post('/payments/razorpay/verify', {
            orderId: order._id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          await fetchCart();
          toast.success('Payment verified and order confirmed!');
          navigate(`/order-confirmation/${data.order.orderNumber}`, { replace: true });
        } catch (err) {
          setPendingOrder(order);
          setPaymentError(err.message || 'Payment verification failed. You can retry below.');
          toast.error(err.message);
        }
      },
      modal: {
        ondismiss: async () => {
          try {
            await api.post('/payments/razorpay/failure', {
              orderId: order._id,
              razorpayOrderId: razorpayOrder.id,
              reason: 'Payment modal closed by customer before completion',
            });
          } catch {
            // ignore
          }
          setPendingOrder(order);
          setPaymentError('Payment was not completed. Retry payment below or view order in your account.');
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', async (response) => {
      const reason = response.error?.description || 'Payment declined by bank/gateway';
      try {
        await api.post('/payments/razorpay/failure', {
          orderId: order._id,
          razorpayOrderId: razorpayOrder.id,
          reason,
        });
      } catch {
        // ignore
      }
      setPendingOrder(order);
      setPaymentError(reason);
      toast.error(reason);
    });
    rzp.open();
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (summary.items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    setPlacing(true);
    setPaymentError('');
    try {
      const payload = {
        shippingAddress,
        paymentMethod,
        couponCode: summary.couponCode || '',
        idempotencyKey,
        saveAddress,
        notes,
        ...(buyNowItem
          ? {
              buyNowItem: {
                productId: buyNowItem.product._id,
                quantity: buyNowItem.quantity,
                size: buyNowItem.size || '',
                color: buyNowItem.color || '',
              },
            }
          : {}),
      };

      const { data } = await api.post('/orders', payload);
      if (saveAddress) {
        refreshUser();
      }

      if (paymentMethod === 'cod') {
        if (!buyNowItem) {
          await fetchCart();
        }
        toast.success('Order confirmed!');
        navigate(`/order-confirmation/${data.order.orderNumber}`, { replace: true });
      } else if (data.paymentMode === 'razorpay_sandbox') {
        setPendingOrder(data.order);
        setPendingRazorpayOrder(data.razorpayOrder);
        setSandboxOpen(true);
      } else {
        setPendingOrder(data.order);
        setPendingRazorpayOrder(data.razorpayOrder);
        launchRazorpayCheckout(data.order, data.razorpayOrder, data.razorpayKeyId);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!pendingOrder) return;
    setPlacing(true);
    setPaymentError('');
    try {
      const { data } = await api.post(`/payments/razorpay/retry/${pendingOrder._id}`);
      setPendingOrder(data.order);
      setPendingRazorpayOrder(data.razorpayOrder);
      if (data.paymentMode === 'razorpay_sandbox') {
        setSandboxOpen(true);
      } else {
        launchRazorpayCheckout(data.order, data.razorpayOrder, data.razorpayKeyId);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (summary.items.length === 0 && !pendingOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title="Nothing to check out"
          description="Add pieces to your bag first before proceeding to checkout."
          actionLabel="Explore Catalog"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="mb-8 pb-5 border-b border-sand flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
            Secure Checkout
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
            Shipping &amp; Payment
          </h1>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs text-muted">
          <Lock className="w-4 h-4 text-sage" />
          <span>256-bit Encrypted Checkout</span>
        </div>
      </div>

      {/* Retry Banner if Razorpay payment failed */}
      {pendingOrder && paymentError && (
        <div className="mb-8 p-5 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red-900">
                Payment Pending for Order {pendingOrder.orderNumber}
              </h3>
              <p className="text-xs text-red-700 mt-0.5">{paymentError}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleRetryPayment}
              disabled={placing}
              className="px-5 py-2.5 rounded-full bg-red-700 text-white text-xs font-semibold hover:bg-red-800 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Payment</span>
            </button>
            <Link
              to={`/order-confirmation/${pendingOrder.orderNumber}`}
              className="px-4 py-2.5 rounded-full border border-red-300 text-red-800 text-xs font-medium hover:bg-red-100"
            >
              View Order
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left: Shipping + Payment */}
        <div className="lg:col-span-7 space-y-8">
          {/* Saved addresses */}
          {user?.addresses?.length > 0 && (
            <div className="p-6 rounded-2xl bg-white border border-sand space-y-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-terracotta" />
                <h2 className="font-serif text-xl font-medium text-ink">Saved Addresses</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {user.addresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => selectSavedAddress(addr)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      shippingAddress.addressLine1 === addr.addressLine1 &&
                      shippingAddress.postalCode === addr.postalCode
                        ? 'border-terracotta bg-terracotta-light/40'
                        : 'border-sand hover:border-ink/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                        {addr.label || 'Saved'}
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-linen text-ink font-medium">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-ink">{addr.fullName}</p>
                    <p className="text-xs text-muted line-clamp-2 mt-0.5">
                      {addr.addressLine1}, {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contact & Shipping Form */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-sand space-y-5">
            <h2 className="font-serif text-2xl font-medium text-ink">Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={shippingAddress.fullName}
                  onChange={(e) =>
                    setShippingAddress({ ...shippingAddress, fullName: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Email for Receipt *
                </label>
                <input
                  type="email"
                  required
                  value={shippingAddress.email}
                  onChange={(e) =>
                    setShippingAddress({ ...shippingAddress, email: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={shippingAddress.phone}
                  onChange={(e) =>
                    setShippingAddress({ ...shippingAddress, phone: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Postal Code *</label>
                <input
                  type="text"
                  required
                  value={shippingAddress.postalCode}
                  onChange={(e) =>
                    setShippingAddress({ ...shippingAddress, postalCode: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Address Line 1 (House / Flat / Street) *
              </label>
              <input
                type="text"
                required
                value={shippingAddress.addressLine1}
                onChange={(e) =>
                  setShippingAddress({ ...shippingAddress, addressLine1: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Address Line 2 / Landmark (Optional)
              </label>
              <input
                type="text"
                value={shippingAddress.addressLine2}
                onChange={(e) =>
                  setShippingAddress({ ...shippingAddress, addressLine2: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={shippingAddress.city}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">State *</label>
                <input
                  type="text"
                  required
                  value={shippingAddress.state}
                  onChange={(e) =>
                    setShippingAddress({ ...shippingAddress, state: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Country *</label>
                <input
                  type="text"
                  required
                  value={shippingAddress.country}
                  onChange={(e) =>
                    setShippingAddress({ ...shippingAddress, country: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="rounded border-sand text-terracotta focus:ring-terracotta"
              />
              <span>Save this shipping address to my profile</span>
            </label>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Order / Gift Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any delivery instructions or gift message..."
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-sand space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl font-medium text-ink">Payment Method</h2>
              {!capabilities.razorpayEnabled && capabilities.sandboxAvailable && (
                <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Sandbox Mode Active
                </span>
              )}
              {!onlinePaymentReady && (
                <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-linen text-muted border border-sand">
                  COD Active · Razorpay Keys Pending
                </span>
              )}
            </div>

            <div className="space-y-3">
              {[
                {
                  id: 'upi',
                  title: 'UPI (GPay, PhonePe, Paytm, BHIM)',
                  badge: onlinePaymentReady ? 'Instant · Zero Fee' : 'Requires Razorpay Keys',
                  desc: 'Pay seamlessly via UPI ID or any UPI app.',
                  icon: Smartphone,
                  iconTone: 'text-terracotta',
                },
                {
                  id: 'card',
                  title: 'Credit / Debit Card',
                  badge: onlinePaymentReady ? 'Visa · Mastercard · RuPay' : 'Requires Razorpay Keys',
                  desc: 'Encrypted card processing via Razorpay.',
                  icon: CreditCard,
                  iconTone: 'text-ink',
                },
                {
                  id: 'netbanking',
                  title: 'NetBanking',
                  badge: onlinePaymentReady ? 'HDFC · ICICI · SBI · Axis' : 'Requires Razorpay Keys',
                  desc: 'Direct login authorization from 40+ Indian banks.',
                  icon: Building2,
                  iconTone: 'text-sky-700',
                },
                {
                  id: 'wallet',
                  title: 'Mobile Wallets',
                  badge: onlinePaymentReady ? 'Amazon Pay · Paytm · Mobikwik' : 'Requires Razorpay Keys',
                  desc: 'One-tap payment using your digital wallet balance.',
                  icon: Wallet,
                  iconTone: 'text-amber-700',
                },
              ].map((method) => (
                <label
                  key={method.id}
                  className={`flex items-start gap-4 p-4 rounded-2xl border transition-all ${
                    !onlinePaymentReady
                      ? 'border-sand/70 bg-cream/60 opacity-60 cursor-not-allowed'
                      : paymentMethod === method.id
                      ? 'border-terracotta bg-terracotta-light/30 cursor-pointer'
                      : 'border-sand hover:border-ink/40 cursor-pointer'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method.id}
                    disabled={!onlinePaymentReady}
                    checked={paymentMethod === method.id}
                    onChange={() => setPaymentMethod(method.id)}
                    className="mt-1 text-terracotta focus:ring-terracotta"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink flex items-center gap-2">
                        <method.icon className={`w-4 h-4 ${method.iconTone}`} />
                        {method.title}
                      </span>
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-linen text-ink">
                        {method.badge}
                      </span>
                    </div>
                    <p className="text-xs text-muted mt-1">{method.desc}</p>
                  </div>
                </label>
              ))}

              {settings.codEnabled && (
                <label
                  className={`flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'cod'
                      ? 'border-terracotta bg-terracotta-light/30'
                      : 'border-sand hover:border-ink/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 text-terracotta focus:ring-terracotta"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-sage" />
                        Cash on Delivery (COD)
                      </span>
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-sage-light text-sage">
                        Pay at Doorstep
                      </span>
                    </div>
                    <p className="text-xs text-muted mt-1">
                      Pay in cash or UPI scan directly to the courier upon doorstep delivery.
                    </p>
                  </div>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 p-6 sm:p-8 rounded-3xl bg-white border border-sand shadow-card space-y-5">
            <h2 className="font-serif text-2xl font-medium text-ink">Order Summary</h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {summary.items.map((item) => (
                <div key={item._id} className="flex items-center gap-3.5">
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-14 h-16 rounded-xl object-cover bg-linen shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{item.product.name}</p>
                    <p className="text-xs text-muted">
                      Qty {item.quantity}
                      {item.size || item.color
                        ? ` · ${[item.size, item.color].filter(Boolean).join(', ')}`
                        : ''}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-ink">
                    {formatCurrency(item.lineTotal, symbol)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="pt-4 border-t border-sand/70">
              {summary.couponCode ? (
                <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-sage-light text-sm text-sage font-medium">
                  <span className="inline-flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    {summary.couponCode} applied
                  </span>
                  <button type="button" onClick={handleRemoveCoupon}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Have a promo code?"
                    className="flex-1 px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm uppercase focus:outline-none focus:border-terracotta"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={!couponInput.trim()}
                    className="px-4 py-2.5 rounded-xl bg-ink text-cream text-xs font-semibold hover:bg-terracotta disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2 text-sm pt-2 border-t border-sand/70">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="text-ink font-medium">
                  {formatCurrency(summary.pricing.itemsSubtotal, symbol)}
                </span>
              </div>
              {summary.pricing.couponDiscount > 0 && (
                <div className="flex justify-between text-sage">
                  <span>Coupon Discount</span>
                  <span>-{formatCurrency(summary.pricing.couponDiscount, symbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Shipping</span>
                <span>
                  {summary.pricing.shippingCharge === 0
                    ? 'FREE'
                    : formatCurrency(summary.pricing.shippingCharge, symbol)}
                </span>
              </div>
              <div className="pt-3 border-t border-sand flex justify-between items-baseline">
                <span className="text-base font-semibold text-ink">Total Payable</span>
                <span className="text-2xl font-semibold text-ink">
                  {formatCurrency(summary.pricing.totalAmount, symbol)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placing}
              className="w-full py-4 px-6 rounded-full bg-ink text-cream text-sm font-semibold hover:bg-terracotta transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {placing
                  ? 'Processing Order...'
                  : paymentMethod === 'cod'
                  ? 'Confirm Cash on Delivery Order'
                  : `Pay ${formatCurrency(summary.pricing.totalAmount, symbol)} via ${paymentMethod.toUpperCase()}`}
              </span>
            </button>
          </div>
        </div>
      </form>

      <SandboxPaymentModal
        open={sandboxOpen}
        order={pendingOrder}
        razorpayOrder={pendingRazorpayOrder}
        initialMethod={paymentMethod}
        storeName={settings.storeName}
        symbol={symbol}
        onSuccess={async (confirmedOrder) => {
          setSandboxOpen(false);
          if (!buyNowItem) {
            await fetchCart();
          }
          toast.success('Payment confirmed!');
          navigate(`/order-confirmation/${confirmedOrder.orderNumber}`, { replace: true });
        }}
        onFailure={(reason) => {
          setSandboxOpen(false);
          setPaymentError(reason);
          toast.error(reason);
        }}
        onClose={() => {
          setSandboxOpen(false);
          setPaymentError(
            'Payment window closed before authorization. Click Retry Payment below to complete your order.'
          );
        }}
      />
    </div>
  );
};

export default CheckoutPage;

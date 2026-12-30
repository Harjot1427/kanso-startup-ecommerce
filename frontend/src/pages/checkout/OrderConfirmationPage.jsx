import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Download, Package, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';
import { EmptyState, PageLoader } from '../../components/common/Skeletons';
import SandboxPaymentModal from '../../components/checkout/SandboxPaymentModal';
import { formatCurrency, formatDate, useDocumentTitle } from '../../utils/helpers';

export const triggerInvoiceDownload = async (orderId, orderNumber) => {
  const response = await api.get(`/orders/${orderId}/invoice`, {
    responseType: 'blob',
  });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', `invoice-${orderNumber}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};

const OrderConfirmationPage = () => {
  const { orderNumber } = useParams();
  const { settings } = useStoreConfig();
  useDocumentTitle(`Order ${orderNumber} — ${settings.storeName || 'Kanso Studio'}`);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [sandboxOrder, setSandboxOrder] = useState(null);
  const symbol = settings.currencySymbol || '₹';

  const loadOrder = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/orders/${orderNumber}`);
      setOrder(data.order);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNumber]);

  const handleRetryPayment = async () => {
    if (!order) return;
    setRetrying(true);
    try {
      const { data } = await api.post(`/payments/razorpay/retry/${order._id}`);
      if (data.paymentMode === 'razorpay_sandbox') {
        setSandboxOrder(data.razorpayOrder);
        setSandboxOpen(true);
        return;
      }
      if (!window.Razorpay) {
        toast.error('Razorpay script is unavailable right now.');
        return;
      }
      const rzp = new window.Razorpay({
        key: data.razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.razorpayOrder.amount,
        currency: data.razorpayOrder.currency,
        name: settings.storeName,
        description: `Retry payment for ${order.orderNumber}`,
        order_id: data.razorpayOrder.id,
        theme: { color: '#B4533C' },
        handler: async (res) => {
          await api.post('/payments/razorpay/verify', {
            orderId: order._id,
            razorpayOrderId: res.razorpay_order_id,
            razorpayPaymentId: res.razorpay_payment_id,
            razorpaySignature: res.razorpay_signature,
          });
          toast.success('Payment verified!');
          loadOrder();
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRetrying(false);
    }
  };

  const handleDownloadInvoice = async () => {
    try {
      await triggerInvoiceDownload(order._id, order.orderNumber);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <PageLoader />;
  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title="Order not found"
          description="We could not locate this order under your account."
          actionLabel="View My Account"
          actionTo="/account"
        />
      </div>
    );
  }

  const isFailedOrUnpaidOnline =
    order.paymentMethod !== 'cod' &&
    ['pending', 'failed'].includes(order.paymentStatus) &&
    order.orderStatus !== 'cancelled';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="p-8 sm:p-10 rounded-3xl bg-white border border-sand shadow-soft text-center space-y-4">
        <div
          className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
            isFailedOrUnpaidOnline
              ? 'bg-amber-50 text-amber-700'
              : 'bg-sage-light text-sage'
          }`}
        >
          {isFailedOrUnpaidOnline ? (
            <AlertCircle className="w-8 h-8" />
          ) : (
            <CheckCircle2 className="w-8 h-8" />
          )}
        </div>

        <span className="inline-block text-xs font-semibold uppercase tracking-widest text-terracotta">
          Order #{order.orderNumber}
        </span>

        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
          {isFailedOrUnpaidOnline
            ? 'Payment Pending for Your Order'
            : 'Thank You! Your Order Is Confirmed'}
        </h1>

        <p className="text-sm text-muted max-w-lg mx-auto">
          {isFailedOrUnpaidOnline
            ? 'Your items are reserved, but online payment has not finished yet. Complete payment below to confirm dispatch.'
            : `We have sent a confirmation summary to ${order.shippingAddress.email}. Placed on ${formatDate(
                order.createdAt
              )}.`}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          {isFailedOrUnpaidOnline && (
            <button
              type="button"
              onClick={handleRetryPayment}
              disabled={retrying}
              className="px-6 py-3 rounded-full bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-dark inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{retrying ? 'Starting payment...' : 'Complete Payment Now'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadInvoice}
            className="px-6 py-3 rounded-full border border-ink text-ink text-sm font-medium hover:bg-linen inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Download Invoice (PDF)</span>
          </button>
          <Link
            to="/account"
            className="px-6 py-3 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta inline-flex items-center gap-2"
          >
            <Package className="w-4 h-4" />
            <span>Track Order Status</span>
          </Link>
        </div>
      </div>

      {/* Order Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white border border-sand space-y-3">
          <h2 className="font-serif text-xl font-medium text-ink">Shipping Details</h2>
          <div className="text-sm text-ink/85 space-y-1">
            <p className="font-semibold text-ink">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.addressLine1}</p>
            {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
            <p>
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.postalCode}
            </p>
            <p>{order.shippingAddress.country}</p>
            <p className="pt-1 text-muted">Phone: {order.shippingAddress.phone}</p>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-sand space-y-3">
          <h2 className="font-serif text-xl font-medium text-ink">Payment &amp; Totals</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-muted">
              <span>Payment Method</span>
              <span className="font-medium text-ink uppercase">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Payment Status</span>
              <span className="font-medium text-ink capitalize">{order.paymentStatus}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Items Subtotal</span>
              <span>{formatCurrency(order.pricing.itemsSubtotal, symbol)}</span>
            </div>
            {order.pricing.couponDiscount > 0 && (
              <div className="flex justify-between text-sage">
                <span>Coupon ({order.pricing.couponCode})</span>
                <span>-{formatCurrency(order.pricing.couponDiscount, symbol)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <span>Shipping</span>
              <span>
                {order.pricing.shippingCharge === 0
                  ? 'FREE'
                  : formatCurrency(order.pricing.shippingCharge, symbol)}
              </span>
            </div>
            <div className="pt-2 border-t border-sand flex justify-between font-semibold text-base text-ink">
              <span>Total Amount</span>
              <span>{formatCurrency(order.pricing.totalAmount, symbol)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="p-6 rounded-2xl bg-white border border-sand space-y-4">
        <h2 className="font-serif text-xl font-medium text-ink">Items Ordered</h2>
        <div className="divide-y divide-sand/60">
          {order.items.map((item, idx) => (
            <div key={idx} className="py-3 flex items-center gap-4">
              <img
                src={item.image}
                alt={item.name}
                className="w-16 h-20 rounded-xl object-cover bg-linen shrink-0"
              />
              <div className="flex-1 min-w-0">
                <Link
                  to={`/product/${item.slug}`}
                  className="font-medium text-ink hover:text-terracotta"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-muted mt-0.5">
                  Qty {item.quantity} × {formatCurrency(item.unitPrice, symbol)}
                  {item.size || item.color
                    ? ` · ${[item.size, item.color].filter(Boolean).join(', ')}`
                    : ''}
                </p>
              </div>
              <span className="font-semibold text-ink">
                {formatCurrency(item.lineTotal, symbol)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <SandboxPaymentModal
        open={sandboxOpen}
        order={order}
        razorpayOrder={sandboxOrder}
        initialMethod={order.paymentMethod}
        storeName={settings.storeName}
        symbol={symbol}
        onSuccess={() => {
          setSandboxOpen(false);
          toast.success('Payment confirmed!');
          loadOrder();
        }}
        onFailure={(reason) => {
          setSandboxOpen(false);
          toast.error(reason);
          loadOrder();
        }}
        onClose={() => setSandboxOpen(false)}
      />
    </div>
  );
};

export default OrderConfirmationPage;

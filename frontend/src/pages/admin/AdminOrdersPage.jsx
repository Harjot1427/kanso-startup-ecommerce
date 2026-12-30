import { useEffect, useState } from 'react';
import { Download, Eye, Search, Truck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';
import { triggerInvoiceDownload } from '../checkout/OrderConfirmationPage';
import {
  formatCurrency,
  formatDate,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
  useDebounce,
  useDocumentTitle,
} from '../../utils/helpers';

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

const AdminOrdersPage = () => {
  useDocumentTitle('Manage Orders — Admin');
  const symbol = useStoreConfig((s) => s.settings.currencySymbol || '₹');

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusForm, setStatusForm] = useState({ orderStatus: '', note: '' });
  const [trackingForm, setTrackingForm] = useState({
    courier: '',
    trackingNumber: '',
    trackingUrl: '',
  });
  const [refundForm, setRefundForm] = useState({
    status: 'none',
    amount: 0,
    referenceId: '',
    notes: '',
  });

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/orders', {
        params: {
          search: debouncedSearch || undefined,
          orderStatus: statusFilter || undefined,
          paymentStatus: paymentFilter || undefined,
          page,
          limit: 15,
        },
      });
      setOrders(data.orders || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter, paymentFilter, page]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setStatusForm({ orderStatus: order.orderStatus, note: '' });
    setTrackingForm({
      courier: order.tracking?.courier || '',
      trackingNumber: order.tracking?.trackingNumber || '',
      trackingUrl: order.tracking?.trackingUrl || '',
    });
    setRefundForm({
      status: order.refund?.status || 'none',
      amount: order.refund?.amount || order.pricing?.totalAmount || 0,
      referenceId: order.refund?.referenceId || '',
      notes: order.refund?.notes || '',
    });
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/admin/orders/${selectedOrder._id}/status`, statusForm);
      setSelectedOrder(data.order);
      toast.success('Order status updated');
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateTracking = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/admin/orders/${selectedOrder._id}/tracking`, trackingForm);
      setSelectedOrder(data.order);
      toast.success('Courier tracking updated');
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCancellationDecision = async (decision) => {
    try {
      const { data } = await api.patch(`/admin/orders/${selectedOrder._id}/cancellation`, {
        decision,
        adminNote:
          decision === 'approved' ? 'Cancellation approved by admin' : 'Already dispatched',
      });
      setSelectedOrder(data.order);
      toast.success(data.message);
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRecordRefund = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/admin/orders/${selectedOrder._id}/refund`, refundForm);
      setSelectedOrder(data.order);
      toast.success('Refund status saved');
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">Orders &amp; Fulfillment</h1>
        <p className="text-sm text-muted">
          Update order progress, add courier tracking, resolve cancellations, and issue refunds.
        </p>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white border border-sand/80 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order #, customer name, email, phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-cream border border-sand text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-xl bg-cream border border-sand text-sm capitalize"
        >
          <option value="">All Order Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
            </option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => {
            setPaymentFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-xl bg-cream border border-sand text-sm"
        >
          <option value="">All Payment Statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-3xl bg-white border border-sand/80 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-linen/70 text-xs uppercase text-muted border-b border-sand">
              <tr>
                <th className="py-3 px-3">Order #</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Payment</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Total</th>
                <th className="py-3 px-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order._id} className="hover:bg-cream/50">
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-ink">
                        {order.orderNumber}
                      </span>
                      {order.cancellation?.status === 'requested' && (
                        <span className="ml-1.5 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                          Cancel Req
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-ink truncate max-w-[140px]">
                        {order.shippingAddress?.fullName}
                      </p>
                      <p className="text-xs text-muted">{order.shippingAddress?.phone}</p>
                    </td>
                    <td className="py-3 px-3 text-xs text-muted whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs uppercase font-medium">
                          {order.paymentMethod}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold capitalize ${
                            PAYMENT_STATUS_STYLES[order.paymentStatus] || ''
                          }`}
                        >
                          {order.paymentStatus}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${
                          ORDER_STATUS_STYLES[order.orderStatus] || ''
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-ink whitespace-nowrap">
                      {formatCurrency(order.pricing?.totalAmount, symbol)}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openOrderModal(order)}
                          className="px-2.5 py-1.5 rounded-full bg-linen hover:bg-ink hover:text-cream text-xs font-semibold transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerInvoiceDownload(order._id, order.orderNumber).catch((err) =>
                              toast.error(err.message)
                            )
                          }
                          className="p-1.5 rounded-lg hover:bg-linen text-muted hover:text-ink"
                          title="Download Invoice"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-sand flex items-center justify-between text-xs text-muted">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} orders)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg border border-sand disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-sand disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detailed Order Management Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-cream w-full max-w-4xl max-h-[92vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-white border-b border-sand flex items-center justify-between">
              <div>
                <span className="font-mono text-sm font-bold text-terracotta">
                  {selectedOrder.orderNumber}
                </span>
                <p className="text-xs text-muted">
                  Placed {formatDate(selectedOrder.createdAt)} ·{' '}
                  {selectedOrder.paymentMethod.toUpperCase()} ({selectedOrder.paymentStatus})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerInvoiceDownload(selectedOrder._id, selectedOrder.orderNumber)
                  }
                  className="px-3.5 py-1.5 rounded-full border border-sand text-xs font-semibold hover:bg-linen inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Invoice PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-2 rounded-full hover:bg-linen"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Cancellation Request Alert */}
              {selectedOrder.cancellation?.status === 'requested' && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-amber-900">
                    <p className="font-bold">Customer Requested Cancellation</p>
                    <p className="mt-0.5">Reason: {selectedOrder.cancellation.reason}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleCancellationDecision('approved')}
                      className="px-3.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-semibold"
                    >
                      Approve &amp; Restore Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancellationDecision('rejected')}
                      className="px-3.5 py-1.5 rounded-full bg-white border border-amber-300 text-xs font-semibold"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              )}

              {/* Items + Shipping */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-white border border-sand space-y-2 text-xs">
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted">
                    Shipping Address
                  </h3>
                  <p className="text-sm font-semibold text-ink">
                    {selectedOrder.shippingAddress?.fullName}
                  </p>
                  <p>{selectedOrder.shippingAddress?.addressLine1}</p>
                  {selectedOrder.shippingAddress?.addressLine2 && (
                    <p>{selectedOrder.shippingAddress.addressLine2}</p>
                  )}
                  <p>
                    {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state}{' '}
                    {selectedOrder.shippingAddress?.postalCode}
                  </p>
                  <p className="text-muted pt-1">
                    {selectedOrder.shippingAddress?.phone} · {selectedOrder.shippingAddress?.email}
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-sand space-y-2 text-xs">
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted">
                    Pricing Breakdown
                  </h3>
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(selectedOrder.pricing?.itemsSubtotal, symbol)}</span>
                  </div>
                  {selectedOrder.pricing?.couponDiscount > 0 && (
                    <div className="flex justify-between text-sage">
                      <span>Coupon ({selectedOrder.pricing?.couponCode})</span>
                      <span>-{formatCurrency(selectedOrder.pricing?.couponDiscount, symbol)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{formatCurrency(selectedOrder.pricing?.shippingCharge, symbol)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-sand font-bold text-sm text-ink">
                    <span>Grand Total</span>
                    <span>{formatCurrency(selectedOrder.pricing?.totalAmount, symbol)}</span>
                  </div>
                </div>
              </div>

              {/* Ordered Products */}
              <div className="p-5 rounded-2xl bg-white border border-sand space-y-3">
                <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted">
                  Ordered Items
                </h3>
                <div className="divide-y divide-sand/50">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-11 h-12 rounded-lg object-cover bg-linen"
                        />
                        <div>
                          <p className="text-sm font-medium text-ink">{item.name}</p>
                          <p className="text-xs text-muted">
                            Qty {item.quantity} × {formatCurrency(item.unitPrice, symbol)}
                            {item.size || item.color
                              ? ` · ${[item.size, item.color].filter(Boolean).join(', ')}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold">
                        {formatCurrency(item.lineTotal, symbol)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Management Forms */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Status Form */}
                <form
                  onSubmit={handleUpdateStatus}
                  className="p-5 rounded-2xl bg-white border border-sand space-y-3"
                >
                  <h4 className="font-serif text-base font-medium">Update Order Status</h4>
                  <select
                    value={statusForm.orderStatus}
                    onChange={(e) => setStatusForm({ ...statusForm, orderStatus: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-sand text-xs capitalize"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Status note (optional)"
                    value={statusForm.note}
                    onChange={(e) => setStatusForm({ ...statusForm, note: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-sand text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta"
                  >
                    Save Status
                  </button>
                </form>

                {/* Tracking Form */}
                <form
                  onSubmit={handleUpdateTracking}
                  className="p-5 rounded-2xl bg-white border border-sand space-y-3"
                >
                  <h4 className="font-serif text-base font-medium flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-terracotta" />
                    Courier Tracking
                  </h4>
                  <input
                    type="text"
                    placeholder="Courier (e.g. BlueDart)"
                    value={trackingForm.courier}
                    onChange={(e) =>
                      setTrackingForm({ ...trackingForm, courier: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-sand text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Tracking Number"
                    value={trackingForm.trackingNumber}
                    onChange={(e) =>
                      setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-sand text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta"
                  >
                    Save Tracking
                  </button>
                </form>

                {/* Refund Form */}
                <form
                  onSubmit={handleRecordRefund}
                  className="p-5 rounded-2xl bg-white border border-sand space-y-3"
                >
                  <h4 className="font-serif text-base font-medium">Refund Record</h4>
                  <select
                    value={refundForm.status}
                    onChange={(e) => setRefundForm({ ...refundForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-sand text-xs capitalize"
                  >
                    <option value="none">None</option>
                    <option value="pending">Pending</option>
                    <option value="processed">Processed</option>
                    <option value="failed">Failed</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="Refund Amount"
                    value={refundForm.amount}
                    onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-sand text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Refund Reference ID"
                    value={refundForm.referenceId}
                    onChange={(e) =>
                      setRefundForm({ ...refundForm, referenceId: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-cream border border-sand text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta"
                  >
                    Update Refund
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;

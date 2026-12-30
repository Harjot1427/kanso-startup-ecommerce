import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Heart,
  Lock,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import useStoreConfig from '../../store/useStoreConfig';
import useWishlistStore from '../../store/useWishlistStore';
import { EmptyState } from '../../components/common/Skeletons';
import { triggerInvoiceDownload } from '../checkout/OrderConfirmationPage';
import {
  formatCurrency,
  formatDate,
  getEffectivePrice,
  ORDER_STATUS_STYLES,
  useDocumentTitle,
} from '../../utils/helpers';

const TRACK_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

const AccountPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'orders';

  const { user, refreshUser } = useAuthStore();
  const { addItem } = useCartStore();
  const { products: wishlistProducts, removeFromWishlist } = useWishlistStore();
  const { settings } = useStoreConfig();
  const symbol = settings.currencySymbol || '₹';

  useDocumentTitle(`My Account — ${settings.storeName || 'Kanso Studio'}`);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [cancelOrderTarget, setCancelOrderTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  // Address form state
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState(null);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false,
  });

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const { data } = await api.get('/orders/my-orders', { params: { limit: 30 } });
      setOrders(data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  const setTab = (tab) => setSearchParams({ tab });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/users/profile', profileForm);
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/users/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password updated successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      if (editingAddrId) {
        await api.put(`/users/addresses/${editingAddrId}`, addrForm);
        toast.success('Address updated');
      } else {
        await api.post('/users/addresses', addrForm);
        toast.success('Address added');
      }
      await refreshUser();
      setShowAddrForm(false);
      setEditingAddrId(null);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/users/addresses/${id}`);
      await refreshUser();
      toast.success('Address removed');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleConfirmCancelOrder = async (e) => {
    e.preventDefault();
    if (!cancelOrderTarget) return;
    try {
      const { data } = await api.post(`/orders/${cancelOrderTarget._id}/cancel`, {
        reason: cancelReason || 'Cancelled by customer',
      });
      toast.success(data.message);
      setCancelOrderTarget(null);
      setCancelReason('');
      fetchOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMoveToCart = async (product) => {
    try {
      await addItem(
        product,
        1,
        product.variants?.sizes?.[0] || '',
        product.variants?.colors?.[0]?.name || '',
        true
      );
      toast.success(`Added "${product.name}" to bag`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tabs = [
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'password', label: 'Security', icon: Lock },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="mb-8 pb-6 border-b border-sand flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
            Customer Account
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
            Hello, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted mt-1">{user?.email}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                activeTab === t.id
                  ? 'bg-ink text-cream'
                  : 'bg-white border border-sand text-ink hover:bg-linen'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          {loadingOrders ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-44 rounded-2xl skeleton-shimmer" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No orders yet"
              description="Once you place an order, you can track shipping progress and download PDF invoices here."
              actionLabel="Start Shopping"
              actionTo="/shop"
            />
          ) : (
            orders.map((order) => {
              const stepIdx = TRACK_STEPS.indexOf(order.orderStatus);
              const canCancel =
                ['pending', 'confirmed', 'processing'].includes(order.orderStatus) &&
                order.cancellation?.status !== 'requested';

              return (
                <div
                  key={order._id}
                  className="p-6 rounded-3xl bg-white border border-sand/80 shadow-card space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sand/60">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to={`/order-confirmation/${order.orderNumber}`}
                          className="font-mono text-sm font-bold text-ink hover:text-terracotta"
                        >
                          {order.orderNumber}
                        </Link>
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${
                            ORDER_STATUS_STYLES[order.orderStatus] || 'bg-linen text-ink'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                        <span className="text-xs text-muted">
                          {order.paymentMethod.toUpperCase()} · Payment{' '}
                          <span className="capitalize font-medium text-ink">
                            {order.paymentStatus}
                          </span>
                        </span>
                      </div>
                      <p className="text-xs text-muted">
                        Placed on {formatDate(order.createdAt)} · Total{' '}
                        <span className="font-semibold text-ink">
                          {formatCurrency(order.pricing.totalAmount, symbol)}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.paymentMethod !== 'cod' &&
                        ['pending', 'failed'].includes(order.paymentStatus) &&
                        order.orderStatus !== 'cancelled' && (
                          <Link
                            to={`/order-confirmation/${order.orderNumber}`}
                            className="px-4 py-2 rounded-full bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-dark"
                          >
                            Pay Now
                          </Link>
                        )}
                      <button
                        type="button"
                        onClick={() =>
                          triggerInvoiceDownload(order._id, order.orderNumber).catch((err) =>
                            toast.error(err.message)
                          )
                        }
                        className="px-4 py-2 rounded-full border border-sand bg-cream text-xs font-semibold text-ink hover:border-ink inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => setCancelOrderTarget(order)}
                          className="px-4 py-2 rounded-full border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>
                            {order.orderStatus === 'processing'
                              ? 'Request Cancel'
                              : 'Cancel Order'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Tracking Stepper */}
                  {order.orderStatus !== 'cancelled' ? (
                    <div className="grid grid-cols-5 gap-2 py-2">
                      {TRACK_STEPS.map((st, idx) => {
                        const completed = idx <= stepIdx;
                        return (
                          <div key={st} className="text-center space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full ${
                                completed ? 'bg-sage' : 'bg-sand'
                              }`}
                            />
                            <span
                              className={`block text-[10px] sm:text-xs capitalize ${
                                completed ? 'text-ink font-semibold' : 'text-muted'
                              }`}
                            >
                              {st}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-red-50 text-xs text-red-800">
                      Order cancelled
                      {order.cancellation?.reason ? ` — ${order.cancellation.reason}` : ''}.
                      {order.refund?.status && order.refund.status !== 'none'
                        ? ` Refund status: ${order.refund.status.toUpperCase()}.`
                        : ''}
                    </div>
                  )}

                  {order.cancellation?.status === 'requested' && (
                    <div className="p-3 rounded-xl bg-amber-50 text-xs text-amber-800">
                      Cancellation request pending admin review ({order.cancellation.reason}).
                    </div>
                  )}

                  {order.tracking?.trackingNumber && (
                    <div className="p-3 rounded-xl bg-linen/80 text-xs text-ink flex items-center gap-2">
                      <Truck className="w-4 h-4 text-terracotta shrink-0" />
                      <span>
                        Courier: <strong>{order.tracking.courier || 'Standard'}</strong> · Tracking
                        #: <strong className="font-mono">{order.tracking.trackingNumber}</strong>
                      </span>
                    </div>
                  )}

                  {/* Items */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-xl bg-cream/80 border border-sand/50"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-14 rounded-lg object-cover bg-linen shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/product/${item.slug}`}
                            className="text-sm font-medium text-ink hover:text-terracotta truncate block"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-muted">
                            {item.quantity} × {formatCurrency(item.unitPrice, symbol)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* WISHLIST TAB */}
      {activeTab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Your wishlist is empty"
              description="Tap the heart icon on any product to save favorites for later."
              actionLabel="Browse Collection"
              actionTo="/shop"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {wishlistProducts.map((p) => (
                <div
                  key={p._id}
                  className="rounded-2xl bg-white border border-sand overflow-hidden shadow-card flex flex-col"
                >
                  <Link to={`/product/${p.slug}`} className="aspect-[4/5] bg-linen overflow-hidden">
                    <img
                      src={p.images?.[0]?.url}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="p-4 flex-1 flex flex-col">
                    <Link
                      to={`/product/${p.slug}`}
                      className="font-medium text-ink text-sm hover:text-terracotta line-clamp-1"
                    >
                      {p.name}
                    </Link>
                    <p className="text-sm font-semibold text-ink mt-1">
                      {formatCurrency(getEffectivePrice(p), symbol)}
                    </p>
                    <div className="mt-auto pt-3 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={p.stock <= 0}
                        onClick={() => handleMoveToCart(p)}
                        className="flex-1 py-2 px-3 rounded-full bg-ink text-cream text-xs font-medium hover:bg-terracotta inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{p.stock <= 0 ? 'Sold Out' : 'Move to Bag'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromWishlist(p._id)}
                        className="p-2 rounded-full border border-sand text-muted hover:text-red-600"
                        aria-label="Remove from wishlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADDRESSES TAB */}
      {activeTab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-medium text-ink">Shipping Addresses</h2>
            <button
              type="button"
              onClick={() => {
                setEditingAddrId(null);
                setAddrForm({
                  label: 'Home',
                  fullName: user?.name || '',
                  phone: user?.phone || '',
                  addressLine1: '',
                  addressLine2: '',
                  city: '',
                  state: '',
                  postalCode: '',
                  country: 'India',
                  isDefault: false,
                });
                setShowAddrForm(true);
              }}
              className="px-5 py-2.5 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Address</span>
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={handleSaveAddress}
              className="p-6 rounded-2xl bg-white border border-sand space-y-4 max-w-2xl"
            >
              <h3 className="font-serif text-xl font-medium">
                {editingAddrId ? 'Edit Address' : 'New Shipping Address'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Label (Home, Office)"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Postal Code"
                  value={addrForm.postalCode}
                  onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                  className="px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Address Line 1"
                value={addrForm.addressLine1}
                onChange={(e) => setAddrForm({ ...addrForm, addressLine1: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
              />
              <input
                type="text"
                placeholder="Address Line 2 (Optional)"
                value={addrForm.addressLine2}
                onChange={(e) => setAddrForm({ ...addrForm, addressLine2: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  className="px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="State"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  className="px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Country"
                  value={addrForm.country}
                  onChange={(e) => setAddrForm({ ...addrForm, country: e.target.value })}
                  className="px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                  className="rounded border-sand text-terracotta"
                />
                <span>Set as default shipping address</span>
              </label>
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta"
                >
                  Save Address
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddrForm(false)}
                  className="px-6 py-2.5 rounded-full border border-sand text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {(!user?.addresses || user.addresses.length === 0) && !showAddrForm ? (
            <EmptyState
              icon={MapPin}
              title="No saved addresses"
              description="Save a home or studio address for faster checkout."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {user?.addresses?.map((addr) => (
                <div
                  key={addr._id}
                  className="p-5 rounded-2xl bg-white border border-sand flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sage-light text-sage text-[11px] font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Default
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-ink">{addr.fullName}</p>
                    <p className="text-muted">
                      {addr.addressLine1}
                      {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                    </p>
                    <p className="text-muted">
                      {addr.city}, {addr.state} {addr.postalCode} · {addr.country}
                    </p>
                    <p className="text-xs text-muted pt-1">Phone: {addr.phone}</p>
                  </div>

                  <div className="flex items-center gap-3 pt-2 border-t border-sand/50 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddrId(addr._id);
                        setAddrForm({ ...addr });
                        setShowAddrForm(true);
                      }}
                      className="text-ink hover:text-terracotta"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr._id)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg p-6 sm:p-8 rounded-3xl bg-white border border-sand space-y-4"
        >
          <h2 className="font-serif text-2xl font-medium text-ink">Personal Information</h2>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Email Address</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-4 py-2.5 rounded-xl bg-linen border border-sand text-sm text-muted"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Phone Number</label>
            <input
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-3 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* PASSWORD TAB */}
      {activeTab === 'password' && (
        <form
          onSubmit={handleChangePassword}
          className="max-w-lg p-6 sm:p-8 rounded-3xl bg-white border border-sand space-y-4"
        >
          <h2 className="font-serif text-2xl font-medium text-ink">Change Password</h2>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="px-6 py-3 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta disabled:opacity-50"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}

      {/* Cancel Order Modal */}
      {cancelOrderTarget && (
        <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCancelOrder}
            className="w-full max-w-md p-6 rounded-3xl bg-white border border-sand shadow-2xl space-y-4"
          >
            <h3 className="font-serif text-xl font-medium text-ink">
              Cancel Order {cancelOrderTarget.orderNumber}
            </h3>
            <p className="text-xs text-muted">
              {cancelOrderTarget.orderStatus === 'processing'
                ? 'Your order is currently being packed, so this will submit a cancellation request for immediate review.'
                : 'Stock will be restored immediately and any online payment will be queued for refund.'}
            </p>
            <textarea
              rows={3}
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation..."
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className="px-4 py-2 rounded-full border border-sand text-xs font-medium"
              >
                Keep Order
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Confirm Cancellation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AccountPage;

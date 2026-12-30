import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';
import { formatCurrency, formatDate, useDocumentTitle } from '../../utils/helpers';

const AdminCouponsPage = () => {
  useDocumentTitle('Coupons — Admin');
  const symbol = useStoreConfig((s) => s.settings.currencySymbol || '₹');

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 0,
    maxDiscount: '',
    expiresAt: '',
    usageLimit: '',
    isActive: true,
  });

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/coupons');
      setCoupons(data.coupons || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', {
        ...form,
        discountValue: Number(form.discountValue),
        minOrderValue: Number(form.minOrderValue || 0),
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      });
      toast.success('Coupon created');
      setModalOpen(false);
      setForm({
        code: '',
        description: '',
        discountType: 'percentage',
        discountValue: 10,
        minOrderValue: 0,
        maxDiscount: '',
        expiresAt: '',
        usageLimit: '',
        isActive: true,
      });
      loadCoupons();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggle = async (coupon) => {
    try {
      await api.put(`/admin/coupons/${coupon._id}`, { isActive: !coupon.isActive });
      toast.success(coupon.isActive ? 'Coupon deactivated' : 'Coupon activated');
      loadCoupons();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    try {
      await api.delete(`/admin/coupons/${coupon._id}`);
      toast.success('Coupon deleted');
      loadCoupons();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">Discount Coupons</h1>
          <p className="text-sm text-muted">
            Create percentage or fixed-amount promo codes with expiration and minimum order rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-5 py-2.5 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create Coupon</span>
        </button>
      </div>

      <div className="rounded-3xl bg-white border border-sand/80 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-linen/70 text-xs uppercase text-muted border-b border-sand">
              <tr>
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Discount</th>
                <th className="py-3.5 px-4">Min Order</th>
                <th className="py-3.5 px-4">Usage</th>
                <th className="py-3.5 px-4">Expires</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    Loading coupons...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    No coupons created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c._id} className="hover:bg-cream/50">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-ink">{c.code}</span>
                      {c.description && <p className="text-xs text-muted">{c.description}</p>}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-terracotta">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}%${
                            c.maxDiscount ? ` (max ${formatCurrency(c.maxDiscount, symbol)})` : ''
                          }`
                        : formatCurrency(c.discountValue, symbol)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {formatCurrency(c.minOrderValue || 0, symbol)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {c.usedCount} / {c.usageLimit ?? '∞'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted">{formatDate(c.expiresAt)}</td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggle(c)}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          c.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                        title="Delete coupon"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium">New Discount Coupon</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full hover:bg-linen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Coupon Code *</label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="SPRING20"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Discount Type *</label>
                  <select
                    value={form.discountType}
                    onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount ({symbol})</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Value *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.discountValue}
                    onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Min Order</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrderValue}
                    onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Max Cap</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={form.maxDiscount}
                    onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Expiration Date *</label>
                  <input
                    type="date"
                    required
                    value={form.expiresAt}
                    onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Usage Limit</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={form.usageLimit}
                    onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="20% off orders above ₹1,500"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
              </div>

              <div className="pt-3 border-t border-sand flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-sand text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta"
                >
                  Create Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCouponsPage;

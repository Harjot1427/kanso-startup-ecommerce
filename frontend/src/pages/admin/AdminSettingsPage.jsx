import { useEffect, useState } from 'react';
import { Plus, Save, Star, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import AdminImageUploader from '../../components/admin/AdminImageUploader';
import useStoreConfig from '../../store/useStoreConfig';
import { formatDate, useDocumentTitle } from '../../utils/helpers';

const AdminSettingsPage = () => {
  useDocumentTitle('Website & Store Settings — Admin');
  const fetchStoreConfig = useStoreConfig((s) => s.fetchStoreConfig);

  const [settings, setSettings] = useState(null);
  const [banners, setBanners] = useState([]);
  const [messages, setMessages] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [bannerModal, setBannerModal] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState(null);
  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    badgeText: '',
    image: { url: '', publicId: '' },
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    placement: 'hero',
    sortOrder: 1,
    isActive: true,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [settingsRes, prodRes] = await Promise.all([
        api.get('/admin/settings'),
        api.get('/admin/products', { params: { limit: 50, status: 'published' } }),
      ]);
      setSettings(settingsRes.data.settings);
      setBanners(settingsRes.data.banners || []);
      setMessages(settingsRes.data.messages || []);
      setProducts(prodRes.data.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', settings);
      toast.success('Storefront settings saved!');
      fetchStoreConfig(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openBannerModal = (banner = null) => {
    if (banner) {
      setEditingBannerId(banner._id);
      setBannerForm({ ...banner });
    } else {
      setEditingBannerId(null);
      setBannerForm({
        title: '',
        subtitle: '',
        badgeText: '',
        image: { url: '', publicId: '' },
        ctaText: 'Shop Now',
        ctaLink: '/shop',
        placement: 'hero',
        sortOrder: banners.length + 1,
        isActive: true,
      });
    }
    setBannerModal(true);
  };

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    if (!bannerForm.image?.url) {
      toast.error('Please upload or paste a banner image URL');
      return;
    }
    try {
      if (editingBannerId) {
        await api.put(`/admin/banners/${editingBannerId}`, bannerForm);
        toast.success('Banner updated');
      } else {
        await api.post('/admin/banners', bannerForm);
        toast.success('Banner added');
      }
      setBannerModal(false);
      await loadData();
      fetchStoreConfig(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteBanner = async (id) => {
    if (!window.confirm('Delete this homepage banner?')) return;
    try {
      await api.delete(`/admin/banners/${id}`);
      toast.success('Banner deleted');
      await loadData();
      fetchStoreConfig(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleFeaturedProduct = async (p) => {
    try {
      await api.put(`/admin/products/${p._id}`, { isFeatured: !p.isFeatured });
      toast.success(
        !p.isFeatured ? `"${p.name}" featured on homepage` : `Removed "${p.name}" from featured`
      );
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading || !settings) {
    return <div className="h-96 rounded-3xl skeleton-shimmer" />;
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">Website &amp; Store Management</h1>
        <p className="text-sm text-muted">
          Control brand identity, homepage banners, shipping rules, COD availability, and contact
          information without touching code.
        </p>
      </div>

      {/* Store Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="p-6 sm:p-8 rounded-3xl bg-white border border-sand/80 shadow-card space-y-6"
      >
        <div className="flex items-center justify-between border-b border-sand pb-4">
          <h2 className="font-serif text-2xl font-medium text-ink">Brand, Shipping &amp; Contact</h2>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Store Name *</label>
            <input
              type="text"
              required
              value={settings.storeName}
              onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tagline</label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Top Announcement Banner Text</label>
          <input
            type="text"
            value={settings.announcementText}
            onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-2">Store Logo (Optional)</label>
          <AdminImageUploader
            multiple={false}
            folder="kanso-studio/branding"
            images={settings.logo?.url ? [settings.logo] : []}
            onChange={(imgs) =>
              setSettings({ ...settings, logo: imgs[0] || { url: '', publicId: '' } })
            }
          />
        </div>

        {/* Shipping & Checkout */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-sand/60">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Flat Shipping Charge ({settings.currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              value={settings.shippingCharge}
              onChange={(e) =>
                setSettings({ ...settings, shippingCharge: Number(e.target.value) })
              }
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Free Shipping Threshold ({settings.currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              value={settings.freeShippingThreshold}
              onChange={(e) =>
                setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })
              }
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={settings.codEnabled}
                onChange={(e) => setSettings({ ...settings, codEnabled: e.target.checked })}
                className="rounded border-sand text-terracotta"
              />
              <span>Enable Cash on Delivery (COD)</span>
            </label>
          </div>
        </div>

        {/* Contact Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-sand/60">
          <div>
            <label className="block text-xs font-semibold mb-1">Contact Email</label>
            <input
              type="email"
              value={settings.contactEmail}
              onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Contact Phone</label>
            <input
              type="text"
              value={settings.contactPhone}
              onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Address</label>
            <input
              type="text"
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Support Hours</label>
            <input
              type="text"
              value={settings.supportHours}
              onChange={(e) => setSettings({ ...settings, supportHours: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
        </div>

        {/* Social Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-sand/60">
          {['instagram', 'facebook', 'twitter', 'youtube'].map((platform) => (
            <div key={platform}>
              <label className="block text-xs font-semibold capitalize mb-1">{platform} URL</label>
              <input
                type="url"
                value={settings.socialLinks?.[platform] || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    socialLinks: { ...settings.socialLinks, [platform]: e.target.value },
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-cream border border-sand text-xs"
              />
            </div>
          ))}
        </div>
      </form>

      {/* Homepage Banners */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-sand/80 shadow-card space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink">
              Homepage Promotional &amp; Hero Banners
            </h2>
            <p className="text-xs text-muted">
              Manage hero carousel slides and special offer banners.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openBannerModal()}
            className="px-5 py-2.5 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Banner</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {banners.map((b) => (
            <div
              key={b._id}
              className="rounded-2xl border border-sand overflow-hidden bg-cream flex flex-col"
            >
              <div className="aspect-[16/9] bg-linen relative">
                <img src={b.image?.url} alt={b.title} className="w-full h-full object-cover" />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-ink/80 text-white text-[10px] font-semibold uppercase">
                  {b.placement}
                </span>
                <span
                  className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                    b.isActive ? 'bg-emerald-600 text-white' : 'bg-stone-300 text-stone-800'
                  }`}
                >
                  {b.isActive ? 'Active' : 'Hidden'}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <h3 className="font-serif text-base font-medium text-ink line-clamp-1">
                  {b.title}
                </h3>
                <p className="text-xs text-muted line-clamp-2 mt-1">{b.subtitle}</p>
                <div className="mt-auto pt-3 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => openBannerModal(b)}
                    className="font-semibold text-terracotta hover:underline"
                  >
                    Edit Banner
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBanner(b._id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Featured Products Curation */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-sand/80 shadow-card space-y-4">
        <div>
          <h2 className="font-serif text-2xl font-medium text-ink">
            Homepage Featured Products Curation
          </h2>
          <p className="text-xs text-muted">
            Click any product below to toggle whether it appears in the Featured section.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
          {products.map((p) => (
            <button
              key={p._id}
              type="button"
              onClick={() => toggleFeaturedProduct(p)}
              className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all ${
                p.isFeatured
                  ? 'border-terracotta bg-terracotta-light/40'
                  : 'border-sand bg-cream hover:border-ink/40'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={p.images?.[0]?.url}
                  alt={p.name}
                  className="w-10 h-10 rounded-lg object-cover bg-linen shrink-0"
                />
                <span className="text-xs font-medium text-ink truncate">{p.name}</span>
              </div>
              <Star
                className={`w-4 h-4 shrink-0 ${
                  p.isFeatured ? 'fill-amber-400 text-amber-500' : 'text-sand'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Recent Contact Inquiries */}
      {messages.length > 0 && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-sand/80 shadow-card space-y-4">
          <h2 className="font-serif text-2xl font-medium text-ink">Customer Contact Inquiries</h2>
          <div className="divide-y divide-sand/60">
            {messages.map((m) => (
              <div key={m._id} className="py-3 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-ink">
                    {m.name} ({m.email})
                  </span>
                  <span className="text-muted">{formatDate(m.createdAt)}</span>
                </div>
                <p className="text-xs font-medium text-terracotta">{m.subject}</p>
                <p className="text-xs text-muted">{m.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Banner Modal */}
      {bannerModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h3 className="font-serif text-xl font-medium">
                {editingBannerId ? 'Edit Banner' : 'Add Homepage Banner'}
              </h3>
              <button
                type="button"
                onClick={() => setBannerModal(false)}
                className="p-2 rounded-full hover:bg-linen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBanner} className="p-6 space-y-4">
              <input
                type="text"
                required
                placeholder="Headline Title *"
                value={bannerForm.title}
                onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
              />
              <textarea
                rows={2}
                placeholder="Subtitle"
                value={bannerForm.subtitle}
                onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Badge text (e.g. NEW DROP)"
                  value={bannerForm.badgeText}
                  onChange={(e) => setBannerForm({ ...bannerForm, badgeText: e.target.value })}
                  className="px-3.5 py-2 rounded-xl bg-cream border border-sand text-xs"
                />
                <select
                  value={bannerForm.placement}
                  onChange={(e) => setBannerForm({ ...bannerForm, placement: e.target.value })}
                  className="px-3.5 py-2 rounded-xl bg-cream border border-sand text-xs"
                >
                  <option value="hero">Hero Carousel</option>
                  <option value="promo">Special Offers Strip</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Button text"
                  value={bannerForm.ctaText}
                  onChange={(e) => setBannerForm({ ...bannerForm, ctaText: e.target.value })}
                  className="px-3.5 py-2 rounded-xl bg-cream border border-sand text-xs"
                />
                <input
                  type="text"
                  placeholder="Button link (e.g. /shop)"
                  value={bannerForm.ctaLink}
                  onChange={(e) => setBannerForm({ ...bannerForm, ctaLink: e.target.value })}
                  className="px-3.5 py-2 rounded-xl bg-cream border border-sand text-xs"
                />
              </div>
              <AdminImageUploader
                multiple={false}
                folder="kanso-studio/banners"
                images={bannerForm.image?.url ? [bannerForm.image] : []}
                onChange={(imgs) =>
                  setBannerForm({
                    ...bannerForm,
                    image: imgs[0] || { url: '', publicId: '' },
                  })
                }
              />
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={bannerForm.isActive}
                  onChange={(e) => setBannerForm({ ...bannerForm, isActive: e.target.checked })}
                  className="rounded border-sand text-terracotta"
                />
                <span>Active on homepage</span>
              </label>
              <div className="pt-3 border-t border-sand flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBannerModal(false)}
                  className="px-4 py-2 rounded-full border border-sand text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta"
                >
                  Save Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettingsPage;

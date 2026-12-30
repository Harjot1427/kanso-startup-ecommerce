import { useEffect, useState } from 'react';
import { Archive, Edit2, Eye, EyeOff, Plus, Search, Star, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import AdminImageUploader from '../../components/admin/AdminImageUploader';
import useStoreConfig from '../../store/useStoreConfig';
import { formatCurrency, useDebounce, useDocumentTitle } from '../../utils/helpers';

const emptyProductForm = {
  name: '',
  sku: '',
  category: '',
  shortDescription: '',
  description: '',
  price: '',
  discountPrice: '',
  stock: 10,
  lowStockThreshold: 5,
  images: [],
  sizesText: '',
  colors: [],
  highlightsText: '',
  tagsText: '',
  isFeatured: false,
  isPublished: true,
};

const AdminProductsPage = () => {
  useDocumentTitle('Manage Products — Admin');
  const symbol = useStoreConfig((s) => s.settings.currencySymbol || '₹');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyProductForm);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#1C1917');
  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    const { data } = await api.get('/admin/categories');
    setCategories(data.categories || []);
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/products', {
        params: {
          search: debouncedSearch || undefined,
          category: categoryFilter || undefined,
          status: statusFilter || undefined,
          page,
          limit: 12,
        },
      });
      setProducts(data.products || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, categoryFilter, statusFilter, page]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...emptyProductForm,
      category: categories[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      sku: p.sku || '',
      category: p.category?._id || p.category || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      price: p.price,
      discountPrice: p.discountPrice ?? '',
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold ?? 5,
      images: p.images || [],
      sizesText: (p.variants?.sizes || []).join(', '),
      colors: p.variants?.colors || [],
      highlightsText: (p.highlights || []).join('\n'),
      tagsText: (p.tags || []).join(', '),
      isFeatured: Boolean(p.isFeatured),
      isPublished: Boolean(p.isPublished),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.category) {
      toast.error('Please select a category');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        sku: form.sku || undefined,
        category: form.category,
        shortDescription: form.shortDescription,
        description: form.description,
        price: Number(form.price),
        discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
        stock: Number(form.stock),
        lowStockThreshold: Number(form.lowStockThreshold),
        images: form.images,
        variants: {
          sizes: form.sizesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          colors: form.colors,
        },
        highlights: form.highlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        tags: form.tagsText
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
        isFeatured: form.isFeatured,
        isPublished: form.isPublished,
      };

      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/admin/products', payload);
        toast.success('Product created');
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleProductFlag = async (p, field) => {
    try {
      await api.put(`/admin/products/${p._id}`, { [field]: !p[field] });
      toast.success('Product updated');
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleArchiveOrDelete = async (p, permanent = false) => {
    if (permanent && !window.confirm(`Permanently delete "${p.name}"?`)) return;
    try {
      const { data } = await api.delete(`/admin/products/${p._id}?permanent=${permanent}`);
      toast.success(data.message);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">Products</h1>
          <p className="text-sm text-muted">Manage catalog items, pricing, variants, and stock.</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="px-5 py-2.5 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta inline-flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white border border-sand/80 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by product name or SKU..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-cream border border-sand text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-xl bg-cream border border-sand text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-xl bg-cream border border-sand text-sm"
        >
          <option value="">All Statuses</option>
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
          <option value="low_stock">Low Stock</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-3xl bg-white border border-sand/80 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-linen/70 text-xs uppercase text-muted border-b border-sand">
              <tr>
                <th className="py-3 px-3">Product</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Price</th>
                <th className="py-3 px-3">Stock</th>
                <th className="py-3 px-3 text-center">Featured</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    No products match the current filters.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p._id} className="hover:bg-cream/50">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={p.images?.[0]?.url}
                          alt={p.name}
                          className="w-10 h-11 rounded-lg object-cover bg-linen shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate max-w-[165px]">{p.name}</p>
                          <p className="text-xs text-muted">{p.sku || p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-muted whitespace-nowrap">
                      {p.category?.name || '—'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <p className="font-semibold text-ink">
                        {formatCurrency(p.discountPrice ?? p.price, symbol)}
                      </p>
                      {p.discountPrice !== null && p.discountPrice < p.price && (
                        <p className="text-xs text-muted line-through">
                          {formatCurrency(p.price, symbol)}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          p.stock <= 0
                            ? 'bg-red-100 text-red-700'
                            : p.stock <= (p.lowStockThreshold || 5)
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sage-light text-sage'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggleProductFlag(p, 'isFeatured')}
                        title="Toggle featured"
                        className={`p-1.5 rounded-full ${
                          p.isFeatured ? 'text-amber-500 bg-amber-50' : 'text-sand hover:text-muted'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${p.isFeatured ? 'fill-current' : ''}`} />
                      </button>
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      {p.isArchived ? (
                        <span className="px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 text-xs font-medium">
                          Archived
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleProductFlag(p, 'isPublished')}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                            p.isPublished
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {p.isPublished ? (
                            <>
                              <Eye className="w-3 h-3" /> Live
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Hidden
                            </>
                          )}
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="p-1.5 rounded-lg hover:bg-linen text-ink"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchiveOrDelete(p, false)}
                          className="p-1.5 rounded-lg hover:bg-linen text-muted"
                          title={p.isArchived ? 'Restore' : 'Archive'}
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchiveOrDelete(p, true)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                          title="Delete permanently"
                        >
                          <Trash2 className="w-4 h-4" />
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
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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

      {/* Add/Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium text-ink">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full hover:bg-linen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category *</label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Original Price *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Discounted Price</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={form.discountPrice}
                    onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock Qty *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">SKU</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="KNS-001"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Short Description</label>
                <input
                  type="text"
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Full Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">Product Images</label>
                <AdminImageUploader
                  images={form.images}
                  onChange={(imgs) => setForm({ ...form, images: imgs })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Sizes / Options (comma separated)
                  </label>
                  <input
                    type="text"
                    value={form.sizesText}
                    onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
                    placeholder="S, M, L, XL"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Color Variants</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newColorName}
                      onChange={(e) => setNewColorName(e.target.value)}
                      placeholder="Color name"
                      className="flex-1 px-3 py-2 rounded-xl bg-cream border border-sand text-xs"
                    />
                    <input
                      type="color"
                      value={newColorHex}
                      onChange={(e) => setNewColorHex(e.target.value)}
                      className="w-10 h-9 rounded-lg border border-sand cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newColorName.trim()) return;
                        setForm({
                          ...form,
                          colors: [
                            ...form.colors,
                            { name: newColorName.trim(), hex: newColorHex },
                          ],
                        });
                        setNewColorName('');
                      }}
                      className="px-3 py-2 rounded-xl bg-linen text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                  {form.colors.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {form.colors.map((c, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-linen text-xs"
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: c.hex }}
                          />
                          {c.name}
                          <button
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                colors: form.colors.filter((_, i) => i !== idx),
                              })
                            }
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Highlights (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={form.highlightsText}
                    onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-cream border border-sand text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={form.tagsText}
                    onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                    placeholder="ceramic, handmade, gift"
                    className="w-full px-3.5 py-2 rounded-xl bg-cream border border-sand text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                    className="rounded border-sand text-terracotta"
                  />
                  <span>Published on storefront</span>
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="rounded border-sand text-terracotta"
                  />
                  <span>Mark as Featured</span>
                </label>
              </div>

              <div className="pt-4 border-t border-sand flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-sand text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPage;

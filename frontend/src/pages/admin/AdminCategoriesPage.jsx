import { useEffect, useState } from 'react';
import { Archive, Edit2, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import AdminImageUploader from '../../components/admin/AdminImageUploader';
import useStoreConfig from '../../store/useStoreConfig';
import { useDocumentTitle } from '../../utils/helpers';

const AdminCategoriesPage = () => {
  useDocumentTitle('Manage Categories — Admin');
  const fetchStoreConfig = useStoreConfig((s) => s.fetchStoreConfig);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    image: { url: '', publicId: '' },
    isActive: true,
    sortOrder: 0,
  });

  const loadCategories = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/categories');
      setCategories(data.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openModal = (cat = null) => {
    if (cat) {
      setEditingId(cat._id);
      setForm({
        name: cat.name,
        description: cat.description || '',
        image: cat.image || { url: '', publicId: '' },
        isActive: Boolean(cat.isActive),
        sortOrder: cat.sortOrder || 0,
      });
    } else {
      setEditingId(null);
      setForm({
        name: '',
        description: '',
        image: { url: '', publicId: '' },
        isActive: true,
        sortOrder: categories.length + 1,
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/admin/categories/${editingId}`, form);
        toast.success('Category updated');
      } else {
        await api.post('/admin/categories', form);
        toast.success('Category created');
      }
      setModalOpen(false);
      await loadCategories();
      fetchStoreConfig(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleActive = async (cat) => {
    try {
      await api.put(`/admin/categories/${cat._id}`, { isActive: !cat.isActive });
      toast.success(cat.isActive ? 'Category deactivated' : 'Category activated');
      await loadCategories();
      fetchStoreConfig(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleArchiveOrDelete = async (cat, permanent = false) => {
    if (permanent && !window.confirm(`Permanently delete category "${cat.name}"?`)) return;
    try {
      const { data } = await api.delete(`/admin/categories/${cat._id}?permanent=${permanent}`);
      toast.success(data.message);
      await loadCategories();
      fetchStoreConfig(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">Categories</h1>
          <p className="text-sm text-muted">Organize departments, category images, and visibility.</p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="px-5 py-2.5 rounded-full bg-ink text-cream text-xs font-semibold hover:bg-terracotta inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="rounded-3xl bg-white border border-sand/80 shadow-card overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/9] bg-linen relative overflow-hidden">
                {cat.image?.url && (
                  <img src={cat.image.url} alt={cat.name} className="w-full h-full object-cover" />
                )}
                <div className="absolute top-3 right-3 flex gap-1.5">
                  {cat.isArchived ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-stone-800 text-white text-[11px] font-medium">
                      Archived
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shadow-sm ${
                        cat.isActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-stone-700'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-serif text-xl font-medium text-ink">{cat.name}</h3>
                  <span className="text-xs text-muted">{cat.productCount || 0} items</span>
                </div>
                <p className="text-xs text-muted mt-1 line-clamp-2">{cat.description}</p>

                <div className="mt-auto pt-4 flex items-center justify-between border-t border-sand/60">
                  <span className="text-[11px] font-mono text-muted">/{cat.slug}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModal(cat)}
                      className="p-2 rounded-lg hover:bg-linen text-ink"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchiveOrDelete(cat, false)}
                      className="p-2 rounded-lg hover:bg-linen text-muted"
                      title={cat.isArchived ? 'Restore' : 'Archive'}
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchiveOrDelete(cat, true)}
                      className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                      title="Delete permanently"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-serif text-2xl font-medium">
                {editingId ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full hover:bg-linen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2">Category Image</label>
                <AdminImageUploader
                  multiple={false}
                  folder="kanso-studio/categories"
                  images={form.image?.url ? [form.image] : []}
                  onChange={(imgs) =>
                    setForm({ ...form, image: imgs[0] || { url: '', publicId: '' } })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-semibold mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                    className="w-full px-4 py-2 rounded-xl bg-cream border border-sand text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded border-sand text-terracotta"
                  />
                  <span>Active on storefront</span>
                </label>
              </div>
              <div className="pt-4 border-t border-sand flex justify-end gap-2">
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
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategoriesPage;

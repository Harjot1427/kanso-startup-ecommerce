import { useState } from 'react';
import { Link2, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';

const AdminImageUploader = ({
  images = [],
  onChange,
  multiple = true,
  folder = 'kanso-studio/products',
}) => {
  const cloudinaryEnabled = useStoreConfig((s) => s.capabilities.cloudinaryEnabled);
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState('');

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach((f) => formData.append('images', f));

    setUploading(true);
    try {
      const { data } = await api.post(`/admin/upload?folder=${encodeURIComponent(folder)}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (multiple) {
        onChange([...images, ...data.images]);
      } else {
        onChange([data.images[0]]);
      }
      toast.success('Image(s) uploaded to Cloudinary');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      toast.error('Please enter a valid http(s) image URL');
      return;
    }
    const newImg = { url: trimmed, publicId: '', alt: '' };
    if (multiple) {
      onChange([...images, newImg]);
    } else {
      onChange([newImg]);
    }
    setUrlInput('');
  };

  const handleRemove = (idx) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-linen border border-sand text-xs font-semibold text-ink hover:border-ink cursor-pointer">
          <Upload className="w-3.5 h-3.5 text-terracotta" />
          <span>{uploading ? 'Uploading...' : 'Upload via Cloudinary'}</span>
          <input
            type="file"
            accept="image/*"
            multiple={multiple}
            onChange={handleFileUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>

        <div className="flex-1 min-w-[220px] flex gap-1.5">
          <div className="relative flex-1">
            <Link2 className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste image URL (https://...)"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-cream border border-sand text-xs focus:outline-none focus:border-terracotta"
            />
          </div>
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-3 py-2 rounded-xl bg-ink text-cream text-xs font-semibold hover:bg-terracotta inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {!cloudinaryEnabled && (
        <p className="text-[11px] text-amber-700">
          Cloudinary credentials are not configured in backend/.env — you can paste direct image
          URLs above or configure Cloudinary for direct file uploads.
        </p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className="relative group aspect-square rounded-xl overflow-hidden bg-linen border border-sand"
            >
              <img src={img.url} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-white/90 text-red-600 shadow-sm opacity-90 hover:opacity-100"
                title="Remove image"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminImageUploader;

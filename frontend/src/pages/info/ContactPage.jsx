import { useState } from 'react';
import { Mail, MapPin, Phone, Clock, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';
import { useDocumentTitle } from '../../utils/helpers';

const ContactPage = () => {
  const { settings } = useStoreConfig();
  useDocumentTitle(`Contact Us — ${settings.storeName || 'Kanso Studio'}`);

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/store/contact', form);
      toast.success(data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-2xl mb-10">
        <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
          Get in Touch
        </span>
        <h1 className="font-serif text-4xl font-medium text-ink mt-1">Contact Our Studio</h1>
        <p className="text-sm text-muted mt-2">
          Questions about an order, custom gifting, or sizing? Drop us a note and our team will
          reply within one business day.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          {[
            { icon: Mail, label: 'Email Support', value: settings.contactEmail },
            { icon: Phone, label: 'Phone / WhatsApp', value: settings.contactPhone },
            { icon: MapPin, label: 'Studio Address', value: settings.address },
            { icon: Clock, label: 'Support Hours', value: settings.supportHours },
          ].map((item) => (
            <div
              key={item.label}
              className="p-5 rounded-2xl bg-white border border-sand flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-linen text-terracotta flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {item.label}
                </p>
                <p className="text-sm font-medium text-ink mt-0.5">{item.value}</p>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-sand shadow-card space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Your Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Subject *</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Order inquiry, bulk gifting, product question..."
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Message *</label>
            <textarea
              rows={5}
              required
              minLength={10}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-7 py-3.5 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Sending...' : 'Send Message'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ContactPage;

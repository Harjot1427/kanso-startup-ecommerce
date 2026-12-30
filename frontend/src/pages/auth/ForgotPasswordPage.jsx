import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { useDocumentTitle } from '../../utils/helpers';

const ForgotPasswordPage = () => {
  useDocumentTitle('Forgot Password — Kanso Studio');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentInfo, setSentInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      setSentInfo(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md p-8 sm:p-10 rounded-3xl bg-white border border-sand shadow-soft space-y-6">
        <div className="space-y-1.5">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
          <h1 className="font-serif text-3xl font-medium text-ink">Forgot Password</h1>
          <p className="text-sm text-muted">
            Enter your account email and we will send a password reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-cream border border-sand text-sm focus:outline-none focus:border-terracotta"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors disabled:opacity-50"
          >
            {submitting ? 'Sending link...' : 'Send Reset Link'}
          </button>
        </form>

        {sentInfo && (
          <div className="p-4 rounded-2xl bg-sage-light border border-sage/20 text-xs text-ink space-y-1.5">
            <p className="font-medium">{sentInfo.message}</p>
            {sentInfo.devResetToken && (
              <p className="pt-1">
                Development preview link:{' '}
                <Link
                  to={`/reset-password/${sentInfo.devResetToken}`}
                  className="text-terracotta font-semibold underline break-all"
                >
                  Open Password Reset Page
                </Link>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;

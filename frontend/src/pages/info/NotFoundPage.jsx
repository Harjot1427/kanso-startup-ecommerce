import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useDocumentTitle } from '../../utils/helpers';

const NotFoundPage = () => {
  useDocumentTitle('Page Not Found — Kanso Studio');

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 text-center">
      <div className="max-w-md space-y-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
          Error 404
        </span>
        <h1 className="font-serif text-5xl font-medium text-ink">Page Not Found</h1>
        <p className="text-sm text-muted leading-relaxed">
          The page you are looking for might have been moved, renamed, or is no longer part of
          our catalog.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/shop"
            className="px-6 py-3 rounded-full border border-sand text-ink text-sm font-medium hover:bg-linen transition-colors"
          >
            Browse Shop
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;

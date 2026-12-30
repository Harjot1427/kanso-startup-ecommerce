import { PackageOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ProductCardSkeleton = () => (
  <div className="rounded-2xl bg-white border border-sand/60 overflow-hidden shadow-card">
    <div className="aspect-[4/5] skeleton-shimmer" />
    <div className="p-4 space-y-2.5">
      <div className="h-3 w-20 rounded skeleton-shimmer" />
      <div className="h-4 w-3/4 rounded skeleton-shimmer" />
      <div className="h-3 w-24 rounded skeleton-shimmer" />
      <div className="pt-2 flex items-center justify-between">
        <div className="h-5 w-20 rounded skeleton-shimmer" />
        <div className="h-9 w-24 rounded-full skeleton-shimmer" />
      </div>
    </div>
  </div>
);

export const ProductDetailSkeleton = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-2 gap-12">
    <div className="space-y-4">
      <div className="aspect-[4/5] rounded-2xl skeleton-shimmer" />
      <div className="grid grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="aspect-square rounded-xl skeleton-shimmer" />
        ))}
      </div>
    </div>
    <div className="space-y-5 pt-4">
      <div className="h-4 w-28 rounded skeleton-shimmer" />
      <div className="h-9 w-4/5 rounded skeleton-shimmer" />
      <div className="h-6 w-40 rounded skeleton-shimmer" />
      <div className="h-24 w-full rounded skeleton-shimmer" />
      <div className="h-12 w-full rounded-xl skeleton-shimmer" />
      <div className="h-12 w-full rounded-xl skeleton-shimmer" />
    </div>
  </div>
);

export const EmptyState = ({
  icon: Icon = PackageOpen,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}) => (
  <div className="text-center py-16 px-6 rounded-2xl bg-white/70 border border-sand/70">
    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-linen flex items-center justify-center text-muted">
      <Icon className="w-7 h-7" />
    </div>
    <h3 className="text-xl font-serif text-ink mb-2">{title}</h3>
    {description && <p className="text-sm text-muted max-w-md mx-auto mb-6">{description}</p>}
    {actionLabel && actionTo && (
      <Link
        to={actionTo}
        className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors"
      >
        {actionLabel}
      </Link>
    )}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-ink text-cream text-sm font-medium hover:bg-terracotta transition-colors"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const PageLoader = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
    <div className="w-8 h-8 rounded-full border-2 border-sand border-t-terracotta animate-spin" />
    <p className="text-xs uppercase tracking-widest text-muted">Loading studio...</p>
  </div>
);

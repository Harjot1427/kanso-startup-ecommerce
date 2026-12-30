import { useEffect, useState } from 'react';

export const formatCurrency = (amount, symbol = '₹') => {
  const num = Number(amount || 0);
  return `${symbol}${num.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
};

export const formatDate = (dateInput) => {
  if (!dateInput) return '—';
  return new Date(dateInput).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const getEffectivePrice = (product) => {
  if (!product) return 0;
  if (
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    product.discountPrice < product.price
  ) {
    return Number(product.discountPrice);
  }
  return Number(product.price || 0);
};

export const getDiscountPercent = (product) => {
  if (!product || !product.price) return 0;
  const eff = getEffectivePrice(product);
  if (eff >= product.price) return 0;
  return Math.round(((product.price - eff) / product.price) * 100);
};

export const useDebounce = (value, delay = 350) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

export const useDocumentTitle = (title, description) => {
  useEffect(() => {
    if (title) {
      document.title = title;
    }
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);
    }
  }, [title, description]);
};

export const ORDER_STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  processing: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  shipped: 'bg-purple-50 text-purple-800 border-purple-200',
  delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export const PAYMENT_STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-stone-100 text-stone-700 border-stone-300',
};

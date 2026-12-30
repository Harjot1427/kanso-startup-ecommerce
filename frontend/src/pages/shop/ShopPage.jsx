import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';
import ProductCard from '../../components/product/ProductCard';
import { EmptyState, ProductCardSkeleton } from '../../components/common/Skeletons';
import { useDebounce, useDocumentTitle } from '../../utils/helpers';

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, settings } = useStoreConfig();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 350);

  const selectedCategory = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const onSale = searchParams.get('onSale') === 'true';
  const featured = searchParams.get('featured') === 'true';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeCategoryName =
    categories.find((c) => c.slug === selectedCategory)?.name || 'All Products';
  useDocumentTitle(
    `${activeCategoryName} — ${settings.storeName || 'Kanso Studio'}`,
    `Shop ${activeCategoryName} at ${settings.storeName || 'Kanso Studio'}.`
  );

  // Sync URL search param if changed externally (e.g. from Navbar)
  useEffect(() => {
    const paramSearch = searchParams.get('search') || '';
    if (paramSearch !== searchInput) {
      setSearchInput(paramSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Push debounced search into URL params
  useEffect(() => {
    const current = searchParams.get('search') || '';
    if (debouncedSearch !== current) {
      const next = new URLSearchParams(searchParams);
      if (debouncedSearch.trim()) {
        next.set('search', debouncedSearch.trim());
      } else {
        next.delete('search');
      }
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    let active = true;
    const fetchCatalog = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/products', {
          params: {
            search: searchParams.get('search') || undefined,
            category: selectedCategory || undefined,
            minPrice: minPrice || undefined,
            maxPrice: maxPrice || undefined,
            inStock: inStock ? 'true' : undefined,
            onSale: onSale ? 'true' : undefined,
            featured: featured ? 'true' : undefined,
            sort,
            page,
            limit: 12,
          },
        });
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchCatalog();
    return () => {
      active = false;
    };
  }, [searchParams, selectedCategory, minPrice, maxPrice, inStock, onSale, featured, sort, page]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === false || value === null || value === undefined) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const FilterControls = () => (
    <div className="space-y-7">
      {/* Categories */}
      <div>
        <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-muted mb-3">
          Categories
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', '')}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors ${
              !selectedCategory
                ? 'bg-ink text-cream font-medium'
                : 'text-ink hover:bg-linen'
            }`}
          >
            All Collections
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                selectedCategory === cat.slug
                  ? 'bg-ink text-cream font-medium'
                  : 'text-ink hover:bg-linen'
              }`}
            >
              <span>{cat.name}</span>
              <span
                className={`text-xs ${
                  selectedCategory === cat.slug ? 'text-cream/75' : 'text-muted'
                }`}
              >
                {cat.productCount || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-muted mb-3">
          Price Range ({settings.currencySymbol || '₹'})
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white border border-sand text-sm focus:outline-none focus:border-terracotta"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white border border-sand text-sm focus:outline-none focus:border-terracotta"
          />
        </div>
      </div>

      {/* Availability & Promotions */}
      <div className="space-y-3">
        <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
          Availability &amp; Offers
        </h3>
        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParam('inStock', e.target.checked)}
            className="rounded border-sand text-terracotta focus:ring-terracotta"
          />
          <span>In stock only</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={onSale}
            onChange={(e) => updateParam('onSale', e.target.checked)}
            className="rounded border-sand text-terracotta focus:ring-terracotta"
          />
          <span>Special offers &amp; discounts</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => updateParam('featured', e.target.checked)}
            className="rounded border-sand text-terracotta focus:ring-terracotta"
          />
          <span>Featured curation</span>
        </label>
      </div>

      <button
        type="button"
        onClick={clearAllFilters}
        className="w-full py-2.5 rounded-full border border-sand text-xs font-semibold text-ink hover:bg-linen transition-colors"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sand pb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
            Catalog
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink mt-1">
            {activeCategoryName}
          </h1>
          <p className="text-sm text-muted mt-1">
            {loading
              ? 'Loading products...'
              : `Showing ${pagination.total} curated ${
                  pagination.total === 1 ? 'piece' : 'pieces'
                }`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search within shop */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-10 pr-8 py-2.5 rounded-full bg-white border border-sand text-sm focus:outline-none focus:border-terracotta"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-sand text-sm font-medium text-ink"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort products"
            className="px-4 py-2.5 rounded-full bg-white border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-28 p-6 rounded-2xl bg-white border border-sand/70 shadow-card">
            <div className="flex items-center gap-2 mb-5 pb-3 border-b border-sand/60">
              <Filter className="w-4 h-4 text-terracotta" />
              <span className="text-sm font-semibold text-ink">Refine Selection</span>
            </div>
            <FilterControls />
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try adjusting your price range, clearing search keywords, or exploring another category."
              actionLabel="Reset Filters"
              onAction={clearAllFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => updateParam('page', pagination.page - 1)}
                    className="px-4 py-2 rounded-full border border-sand bg-white text-sm font-medium text-ink disabled:opacity-40 hover:bg-linen"
                  >
                    Previous
                  </button>
                  {Array.from({ length: pagination.totalPages }).map((_, idx) => {
                    const pNum = idx + 1;
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => updateParam('page', pNum)}
                        className={`w-10 h-10 rounded-full text-sm font-medium transition-colors ${
                          pNum === pagination.page
                            ? 'bg-ink text-cream'
                            : 'bg-white border border-sand text-ink hover:bg-linen'
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateParam('page', pagination.page + 1)}
                    className="px-4 py-2 rounded-full border border-sand bg-white text-sm font-medium text-ink disabled:opacity-40 hover:bg-linen"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-ink/40"
          />
          <div className="relative ml-auto w-80 max-w-[85vw] bg-cream h-full z-10 p-6 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-sand">
              <span className="font-serif text-xl font-medium">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 rounded-full hover:bg-linen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterControls />
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopPage;

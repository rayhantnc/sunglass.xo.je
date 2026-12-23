import {ChevronDown, SlidersHorizontal, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {Link, useParams, useSearchParams} from 'react-router-dom';
import {ProductCard} from '../components/ProductCard';
import {useStore} from '../context/StoreContext';
import {api} from '../lib/api';
import type {Brand, Product, ProductFacets} from '../types/store';

export function ShopPage() {
  const {slug} = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const {bootstrap} = useStore();
  const isBrandRoute = window.location.pathname.startsWith('/brand/');
  const isCategoryRoute = window.location.pathname.startsWith('/category/');

  const [products, setProducts] = useState<Product[]>([]);
  const [facets, setFacets] = useState<ProductFacets | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [brandDetail, setBrandDetail] = useState<Brand | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeCategorySlug = isCategoryRoute && slug ? slug : searchParams.get('category') || '';
  const activeBrandSlug = isBrandRoute && slug ? slug : searchParams.get('brand') || '';
  const currentPage = Number(searchParams.get('page') || 1);
  const currentSort = searchParams.get('sort') || 'popular';

  useEffect(() => {
    if (isBrandRoute && slug) {
      const found = bootstrap?.brands.find((b) => b.slug === slug) || null;
      setBrandDetail(found);
    } else {
      setBrandDetail(null);
    }
  }, [isBrandRoute, slug, bootstrap?.brands]);

  useEffect(() => {
    const query = new URLSearchParams(searchParams);
    if (isCategoryRoute && slug) query.set('category', slug);
    if (isBrandRoute && slug) query.set('brand', slug);
    query.set('perPage', '12');

    let cancelled = false;
    setLoading(true);
    api
      .products(query)
      .then((res) => {
        if (cancelled) return;
        setProducts(res.products);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setFacets(res.facets);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [searchParams, isCategoryRoute, isBrandRoute, slug]);

  const toggleMulti = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    const existing = (next.get(key) || '').split(',').filter(Boolean);
    const updated = existing.includes(value) ? existing.filter((x) => x !== value) : [...existing, value];
    if (updated.length > 0) next.set(key, updated.join(','));
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.set('page', '1');
    setSearchParams(next);
  };

  const isSelected = (key: string, value: string) =>
    (searchParams.get(key) || '').split(',').filter(Boolean).includes(value);

  const activeCategoryObj = bootstrap?.categories.find((c) => c.slug === activeCategorySlug);
  const pageTitle = brandDetail
    ? brandDetail.name
    : activeCategoryObj
      ? activeCategoryObj.name
      : searchParams.get('offer') === 'true'
        ? 'Special Offers'
        : searchParams.get('flag') === 'new'
          ? 'New Arrivals'
          : searchParams.get('q')
            ? `Search: “${searchParams.get('q')}”`
            : 'All Eyewear';

  const FilterPanel = () => (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-obsidian">Filters</span>
        <button
          type="button"
          onClick={() => setSearchParams(new URLSearchParams())}
          className="text-xs text-forest hover:underline cursor-pointer"
        >
          Reset
        </button>
      </div>

      {/* Category */}
      {!isCategoryRoute && bootstrap && (
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold uppercase tracking-[0.1em] text-muted mb-2">Category</legend>
          {bootstrap.categories.map((cat) => (
            <label key={cat.id} className="flex items-center gap-2.5 cursor-pointer text-obsidian/85 hover:text-obsidian">
              <input
                type="checkbox"
                checked={isSelected('category', cat.slug)}
                onChange={() => toggleMulti('category', cat.slug)}
                className="accent-forest"
              />
              <span>{cat.name}</span>
            </label>
          ))}
        </fieldset>
      )}

      {/* Gender */}
      <fieldset className="space-y-2 pt-4 border-t border-line">
        <legend className="text-xs font-semibold uppercase tracking-[0.1em] text-muted mb-2">Gender</legend>
        {['men', 'women', 'kids', 'unisex'].map((g) => (
          <label key={g} className="flex items-center gap-2.5 cursor-pointer capitalize text-obsidian/85">
            <input type="checkbox" checked={isSelected('gender', g)} onChange={() => toggleMulti('gender', g)} className="accent-forest" />
            <span>{g}</span>
          </label>
        ))}
      </fieldset>

      {/* Price Range */}
      <div className="pt-4 border-t border-line space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Price Range (BDT)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min ৳"
            value={searchParams.get('minPrice') || ''}
            onChange={(e) => setParam('minPrice', e.target.value || null)}
            className="px-2.5 py-1.5 text-xs bg-ivory border border-line focus:border-gold focus:outline-none"
          />
          <input
            type="number"
            placeholder="Max ৳"
            value={searchParams.get('maxPrice') || ''}
            onChange={(e) => setParam('maxPrice', e.target.value || null)}
            className="px-2.5 py-1.5 text-xs bg-ivory border border-line focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {/* Shape */}
      {facets && facets.shapes.length > 0 && (
        <fieldset className="space-y-2 pt-4 border-t border-line">
          <legend className="text-xs font-semibold uppercase tracking-[0.1em] text-muted mb-2">Frame Shape</legend>
          {facets.shapes.map((shape) => (
            <label key={shape} className="flex items-center gap-2.5 cursor-pointer text-obsidian/85">
              <input type="checkbox" checked={isSelected('shape', shape)} onChange={() => toggleMulti('shape', shape)} className="accent-forest" />
              <span>{shape}</span>
            </label>
          ))}
        </fieldset>
      )}

      {/* Material & Rim Type */}
      {facets && facets.materials.length > 0 && (
        <fieldset className="space-y-2 pt-4 border-t border-line">
          <legend className="text-xs font-semibold uppercase tracking-[0.1em] text-muted mb-2">Material</legend>
          {facets.materials.map((mat) => (
            <label key={mat} className="flex items-center gap-2.5 cursor-pointer text-obsidian/85">
              <input type="checkbox" checked={isSelected('material', mat)} onChange={() => toggleMulti('material', mat)} className="accent-forest" />
              <span>{mat}</span>
            </label>
          ))}
        </fieldset>
      )}

      {facets && facets.sizes.length > 0 && (
        <fieldset className="space-y-2 pt-4 border-t border-line">
          <legend className="text-xs font-semibold uppercase tracking-[0.1em] text-muted mb-2">Frame Size</legend>
          {facets.sizes.map((sz) => (
            <label key={sz} className="flex items-center gap-2.5 cursor-pointer text-obsidian/85">
              <input type="checkbox" checked={isSelected('size', sz)} onChange={() => toggleMulti('size', sz)} className="accent-forest" />
              <span>{sz}</span>
            </label>
          ))}
        </fieldset>
      )}

      {/* Brand */}
      {!isBrandRoute && bootstrap && (
        <div className="pt-4 border-t border-line">
          <label htmlFor="brand-filter" className="block text-xs font-semibold uppercase tracking-[0.1em] text-muted mb-2">
            Brand
          </label>
          <select
            id="brand-filter"
            value={activeBrandSlug}
            onChange={(e) => setParam('brand', e.target.value || null)}
            className="w-full px-2.5 py-2 text-xs bg-ivory border border-line focus:border-gold focus:outline-none"
          >
            <option value="">All Brands ({bootstrap.brands.length})</option>
            {bootstrap.brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Lens & Features */}
      <fieldset className="space-y-2 pt-4 border-t border-line">
        <legend className="text-xs font-semibold uppercase tracking-[0.1em] text-muted mb-2">Lens & Availability</legend>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={searchParams.get('polarized') === 'true'}
            onChange={(e) => setParam('polarized', e.target.checked ? 'true' : null)}
            className="accent-forest"
          />
          <span>Polarized</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={searchParams.get('photochromic') === 'true'}
            onChange={(e) => setParam('photochromic', e.target.checked ? 'true' : null)}
            className="accent-forest"
          />
          <span>Photochromic</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={searchParams.get('rxCompatible') === 'true'}
            onChange={(e) => setParam('rxCompatible', e.target.checked ? 'true' : null)}
            className="accent-forest"
          />
          <span>Prescription Ready</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={searchParams.get('inStock') === 'true'}
            onChange={(e) => setParam('inStock', e.target.checked ? 'true' : null)}
            className="accent-forest"
          />
          <span>In Stock Only</span>
        </label>
      </fieldset>
    </div>
  );

  return (
    <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-10">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-muted mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-obsidian">Home</Link>
        <span>/</span>
        {isBrandRoute ? (
          <>
            <Link to="/brands" className="hover:text-obsidian">Brands</Link>
            <span>/</span>
          </>
        ) : null}
        <span className="text-obsidian">{pageTitle}</span>
      </nav>

      {/* Brand Banner OR Collection Header */}
      {brandDetail ? (
        <div className="relative bg-obsidian text-ivory mb-12 overflow-hidden min-h-[220px] flex items-end p-8 sm:p-12">
          {brandDetail.bannerUrl && (
            <img src={brandDetail.bannerUrl} alt={brandDetail.name} className="absolute inset-0 w-full h-full object-cover opacity-50" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/45 to-transparent" />
          <div className="relative z-10 max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold mb-2">{brandDetail.tier} Collection</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium">{brandDetail.name}</h1>
            <p className="mt-3 text-sm text-ivory/80 leading-relaxed">{brandDetail.description}</p>
          </div>
        </div>
      ) : (
        <div className="pb-8 mb-8 border-b border-line flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-obsidian">{pageTitle}</h1>
            {activeCategoryObj && (
              <p className="mt-2 text-sm text-muted max-w-2xl">{activeCategoryObj.description}</p>
            )}
          </div>
          <p className="text-xs text-muted tabular-nums">{total} {total === 1 ? 'frame' : 'frames'} available</p>
        </div>
      )}

      {/* Sort & Mobile Filter Bar */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="lg:hidden inline-flex items-center gap-2 px-4 py-2 text-xs font-medium uppercase tracking-[0.1em] border border-line text-obsidian"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filters</span>
        </button>

        <div className="ml-auto flex items-center gap-2 text-xs">
          <span className="text-muted">Sort:</span>
          <div className="relative">
            <select
              value={currentSort}
              onChange={(e) => setParam('sort', e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 bg-ivory border border-line text-xs font-medium text-obsidian focus:outline-none focus:border-gold cursor-pointer"
            >
              <option value="popular">Popularity</option>
              <option value="latest">Latest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-28">
          <FilterPanel />
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 animate-pulse">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[4/3] bg-sand" />
                  <div className="h-3 w-20 bg-sand" />
                  <div className="h-5 w-4/5 bg-sand" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-20 text-center border border-line bg-sand px-6">
              <h2 className="font-serif text-3xl text-obsidian">No eyewear matched your selection</h2>
              <p className="mt-2 text-sm text-muted">
                {brandDetail
                  ? `No demo products are currently stocked under ${brandDetail.name}. Administrators can add items in the Admin Console.`
                  : 'Try relaxing one or more filters to browse the collection.'}
              </p>
              <button
                type="button"
                onClick={() => setSearchParams(new URLSearchParams())}
                className="mt-6 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.12em] bg-obsidian text-ivory hover:bg-forest cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-14 pt-6 border-t border-line flex items-center justify-center gap-2">
                  {Array.from({length: totalPages}, (_, idx) => idx + 1).map((pg) => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => {
                        const next = new URLSearchParams(searchParams);
                        next.set('page', String(pg));
                        setSearchParams(next);
                        window.scrollTo({top: 0, behavior: 'smooth'});
                      }}
                      className={`w-9 h-9 text-xs tabular-nums border cursor-pointer transition-colors ${
                        pg === currentPage
                          ? 'bg-obsidian text-ivory border-obsidian'
                          : 'border-line text-obsidian hover:bg-sand'
                      }`}
                    >
                      {pg}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/50 flex justify-start lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-[90vw] bg-ivory h-full p-6 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <span className="font-serif text-2xl">Filters</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  );
}

import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CarCard } from '../components/CarCard';
import { SkeletonCard } from '../components/SkeletonCard';
import { useApp } from '../context/AppContext';
import { CAR_BRANDS, CAR_BRANDS_MODELS, MOROCCAN_CITIES } from '../data/morocco';
import { fetchActiveListings } from '../services/listingsService';
import { CarListing, FuelType, GearboxType, ListingFilters } from '../types/listing';
import { updateSeoMeta } from '../utils/seo';

const PAGE_SIZE = 9;

export function ListingsPage() {
  const { lang, t, path } = useApp();

  const initialFilters = useMemo<ListingFilters>(() => {
    const qs = path.includes('?') ? path.split('?')[1] : '';
    const params = new URLSearchParams(qs);
    return {
      query: params.get('q') || '',
      brand: params.get('brand') || '',
      model: params.get('model') || '',
      city: params.get('city') || '',
      priceMin: params.get('priceMin') ? Number(params.get('priceMin')) : undefined,
      priceMax: params.get('priceMax') ? Number(params.get('priceMax')) : undefined,
      yearMin: params.get('yearMin') ? Number(params.get('yearMin')) : undefined,
      yearMax: params.get('yearMax') ? Number(params.get('yearMax')) : undefined,
      fuel: (params.get('fuel') as FuelType) || '',
      gearbox: (params.get('gearbox') as GearboxType) || '',
      mileageMax: params.get('mileageMax') ? Number(params.get('mileageMax')) : undefined,
      sort: (params.get('sort') as ListingFilters['sort']) || 'newest',
    };
  }, [path]);

  const [filters, setFilters] = useState<ListingFilters>(initialFilters);
  const [listings, setListings] = useState<CarListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  useEffect(() => {
    updateSeoMeta({
      title: `${t.listings.title} | ${t.brandName}`,
      description: t.hero.subtitle,
    });
  }, [t]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchActiveListings(filters)
      .then((data) => {
        if (!cancelled) {
          setListings(data);
          setVisibleCount(PAGE_SIZE);
        }
      })
      .catch(() => {
        if (!cancelled) setListings([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filters]);

  const availableModels = filters.brand ? CAR_BRANDS_MODELS[filters.brand] || [] : [];

  const updateFilter = <K extends keyof ListingFilters>(key: K, value: ListingFilters[K]) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'brand') next.model = '';
      return next;
    });
  };

  const clearAllFilters = () => {
    setFilters({ sort: 'newest' });
  };

  const visibleListings = listings.slice(0, visibleCount);
  const hasMore = visibleCount < listings.length;

  const filterFormContent = (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-ink-muted mb-1.5">
          {t.hero.searchBtn}
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-ink-subtle absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={filters.query || ''}
            onChange={(e) => updateFilter('query', e.target.value)}
            placeholder={t.hero.searchPlaceholder}
            className="w-full min-h-[42px] ps-9 pe-3 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink-muted mb-1.5">
          {t.listings.brand}
        </label>
        <select
          value={filters.brand || ''}
          onChange={(e) => updateFilter('brand', e.target.value)}
          className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
        >
          <option value="">{t.hero.allBrands}</option>
          {CAR_BRANDS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {filters.brand && availableModels.length > 0 && (
        <div>
          <label className="block text-xs font-bold text-ink-muted mb-1.5">
            {t.listings.model}
          </label>
          <select
            value={filters.model || ''}
            onChange={(e) => updateFilter('model', e.target.value)}
            className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
          >
            <option value="">{t.listings.model}</option>
            {availableModels.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs font-bold text-ink-muted mb-1.5">
          {t.listings.city}
        </label>
        <select
          value={filters.city || ''}
          onChange={(e) => updateFilter('city', e.target.value)}
          className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
        >
          <option value="">{t.hero.allCities}</option>
          {MOROCCAN_CITIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c[lang]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-bold text-ink-muted mb-1.5">
            {t.listings.priceMin}
          </label>
          <input
            type="number"
            min={0}
            step={5000}
            value={filters.priceMin || ''}
            onChange={(e) =>
              updateFilter('priceMin', e.target.value ? Number(e.target.value) : undefined)
            }
            className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm tabular-nums text-ink focus:outline-none focus:border-brand-primary"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-ink-muted mb-1.5">
            {t.listings.priceMax}
          </label>
          <input
            type="number"
            min={0}
            step={5000}
            value={filters.priceMax || ''}
            onChange={(e) =>
              updateFilter('priceMax', e.target.value ? Number(e.target.value) : undefined)
            }
            className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm tabular-nums text-ink focus:outline-none focus:border-brand-primary"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-bold text-ink-muted mb-1.5">
            {t.listings.yearMin}
          </label>
          <input
            type="number"
            min={1980}
            max={2027}
            value={filters.yearMin || ''}
            onChange={(e) =>
              updateFilter('yearMin', e.target.value ? Number(e.target.value) : undefined)
            }
            placeholder="2015"
            className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm tabular-nums text-ink focus:outline-none focus:border-brand-primary"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-ink-muted mb-1.5">
            {t.listings.yearMax}
          </label>
          <input
            type="number"
            min={1980}
            max={2027}
            value={filters.yearMax || ''}
            onChange={(e) =>
              updateFilter('yearMax', e.target.value ? Number(e.target.value) : undefined)
            }
            placeholder="2026"
            className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm tabular-nums text-ink focus:outline-none focus:border-brand-primary"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink-muted mb-1.5">
          {t.listings.fuel}
        </label>
        <select
          value={filters.fuel || ''}
          onChange={(e) => updateFilter('fuel', (e.target.value as FuelType) || '')}
          className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
        >
          <option value="">--</option>
          <option value="diesel">{t.fuels.diesel}</option>
          <option value="petrol">{t.fuels.petrol}</option>
          <option value="hybrid">{t.fuels.hybrid}</option>
          <option value="electric">{t.fuels.electric}</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink-muted mb-1.5">
          {t.listings.gearbox}
        </label>
        <select
          value={filters.gearbox || ''}
          onChange={(e) => updateFilter('gearbox', (e.target.value as GearboxType) || '')}
          className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
        >
          <option value="">--</option>
          <option value="manual">{t.gearboxes.manual}</option>
          <option value="automatic">{t.gearboxes.automatic}</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink-muted mb-1.5">
          {t.listings.mileageMax}
        </label>
        <input
          type="number"
          min={0}
          step={10000}
          value={filters.mileageMax || ''}
          onChange={(e) =>
            updateFilter('mileageMax', e.target.value ? Number(e.target.value) : undefined)
          }
          placeholder="150000"
          className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm tabular-nums text-ink focus:outline-none focus:border-brand-primary"
        />
      </div>

      <button
        type="button"
        onClick={clearAllFilters}
        className="w-full min-h-[42px] rounded-xl border border-hairline text-sm font-semibold text-ink-muted hover:text-ink hover:bg-muted transition-colors cursor-pointer"
      >
        {t.listings.clearFilters}
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">{t.listings.title}</h1>
          <p className="text-sm text-ink-muted mt-1 tabular-nums">
            {listings.length} {t.listings.resultsCount}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-card border border-hairline text-sm font-semibold text-ink cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {t.listings.filters}
          </button>

          <select
            value={filters.sort || 'newest'}
            onChange={(e) =>
              updateFilter('sort', e.target.value as ListingFilters['sort'])
            }
            aria-label="Sort"
            className="min-h-[44px] px-3.5 rounded-xl bg-card border border-hairline text-sm font-medium text-ink focus:outline-none focus:border-brand-primary"
          >
            <option value="newest">{t.listings.sortNewest}</option>
            <option value="price_asc">{t.listings.sortPriceAsc}</option>
            <option value="price_desc">{t.listings.sortPriceDesc}</option>
          </select>

          <div className="hidden sm:flex items-center bg-card border border-hairline rounded-xl p-1">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                layout === 'grid'
                  ? 'bg-brand-secondary text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="List view"
              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                layout === 'list'
                  ? 'bg-brand-secondary text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-card rounded-2xl border border-hairline p-5 sticky top-20">
          <h2 className="text-base font-bold text-ink mb-4">{t.listings.filters}</h2>
          {filterFormContent}
        </aside>

        {/* Results */}
        <div className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="bg-card rounded-2xl border border-hairline p-10 text-center space-y-3">
              <p className="text-lg font-bold text-ink">{t.listings.noResults}</p>
              <p className="text-sm text-ink-muted">{t.listings.noResultsHint}</p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[44px] px-5 rounded-xl bg-brand-primary text-brand-secondary font-bold text-sm cursor-pointer"
              >
                {t.listings.clearFilters}
              </button>
            </div>
          ) : (
            <>
              <div
                className={
                  layout === 'list'
                    ? 'flex flex-col gap-4'
                    : 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6'
                }
              >
                {visibleListings.map((listing) => (
                  <CarCard key={listing.id} listing={listing} layout={layout} />
                ))}
              </div>

              {hasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="min-h-[44px] px-6 rounded-xl bg-card border border-hairline hover:border-brand-primary text-sm font-bold text-ink transition-colors cursor-pointer"
                  >
                    {t.listings.loadMore}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-card h-full overflow-y-auto p-5 shadow-2xl z-10">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-hairline">
              <h2 className="text-lg font-bold text-ink">{t.listings.filters}</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-muted"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterFormContent}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-brand-primary text-brand-secondary font-bold text-sm"
            >
              {t.hero.searchBtn} ({listings.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

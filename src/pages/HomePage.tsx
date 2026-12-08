import { ArrowLeft, ArrowRight, Plus, Search, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { CarCard } from '../components/CarCard';
import { SkeletonCard } from '../components/SkeletonCard';
import { useApp } from '../context/AppContext';
import { CAR_BRANDS, MOROCCAN_CITIES } from '../data/morocco';
import { fetchActiveListings } from '../services/listingsService';
import { CarListing } from '../types/listing';
import { updateSeoMeta } from '../utils/seo';

const HERO_IMAGE = '/src/assets/images/hero_casablanca_coupe_1796744424486.jpg';

const POPULAR_BRANDS = ['Dacia', 'Renault', 'Volkswagen', 'Peugeot', 'Hyundai', 'Mercedes-Benz'];

export function HomePage() {
  const { lang, t, isRtl, navigate } = useApp();
  const [listings, setListings] = useState<CarListing[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('');
  const [city, setCity] = useState('');
  const [priceMax, setPriceMax] = useState('');

  useEffect(() => {
    updateSeoMeta({
      title: `${t.brandName} | ${t.brandSub} – ${t.hero.headline}`,
      description: t.hero.subtitle,
      image: HERO_IMAGE,
    });
  }, [t]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchActiveListings({ sort: 'newest' })
      .then((data) => {
        if (!cancelled) setListings(data.slice(0, 6));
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
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (brand) params.set('brand', brand);
    if (city) params.set('city', city);
    if (priceMax) params.set('priceMax', priceMax);
    const qs = params.toString();
    navigate(qs ? `/cars?${qs}` : '/cars');
  };

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-14 pb-10">
      {/* Hero Section */}
      <section className="relative bg-brand-secondary text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={HERO_IMAGE}
            alt="El Hamza Auto Morocco"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-secondary via-brand-secondary/75 to-brand-secondary/40" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="max-w-3xl space-y-5">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight text-balance text-white">
              {t.hero.headline}
            </h1>
            <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl">
              {t.hero.subtitle}
            </p>

            {/* Primary Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-6 bg-card text-ink p-3 sm:p-4 rounded-2xl shadow-xl border border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5"
            >
              <div className="lg:col-span-4 relative">
                <Search className="w-4 h-4 text-ink-subtle absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.hero.searchPlaceholder}
                  className="w-full min-h-[44px] ps-10 pe-3 rounded-xl bg-muted border border-hairline text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div className="lg:col-span-3">
                <select
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  aria-label={t.listings.brand}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
                >
                  <option value="">{t.hero.allBrands}</option>
                  {CAR_BRANDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  aria-label={t.listings.city}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
                >
                  <option value="">{t.hero.allCities}</option>
                  {MOROCCAN_CITIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3 flex gap-2">
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  placeholder={t.hero.priceMax}
                  className="w-1/2 lg:w-28 min-h-[44px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:outline-none focus:border-brand-primary"
                />
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.hero.searchBtn}
                </button>
              </div>
            </form>

            {/* Secondary Action + Unboxed Trust Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-brand-primary shrink-0" />
                  {t.hero.trust1}
                </span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span>{t.hero.trust2}</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span>{t.hero.trust3}</span>
              </div>

              <button
                type="button"
                onClick={() => navigate('/post')}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-brand-primary" />
                {t.hero.postCta}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Filters: Brands & Budgets */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card rounded-2xl border border-hairline p-5">
            <h2 className="text-sm font-bold text-ink mb-3">{t.home.quickBrands}</h2>
            <div className="flex flex-wrap gap-2">
              {POPULAR_BRANDS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => navigate(`/cars?brand=${encodeURIComponent(item)}`)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-muted hover:bg-brand-primary hover:text-brand-secondary text-sm font-semibold text-ink transition-colors cursor-pointer"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-hairline p-5">
            <h2 className="text-sm font-bold text-ink mb-3">{t.home.quickBudget}</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('/cars?priceMax=80000')}
                className="min-h-[40px] px-3.5 rounded-xl bg-muted hover:bg-brand-primary hover:text-brand-secondary text-sm font-semibold text-ink transition-colors cursor-pointer tabular-nums"
              >
                {t.home.under80k}
              </button>
              <button
                type="button"
                onClick={() => navigate('/cars?priceMin=80000&priceMax=150000')}
                className="min-h-[40px] px-3.5 rounded-xl bg-muted hover:bg-brand-primary hover:text-brand-secondary text-sm font-semibold text-ink transition-colors cursor-pointer tabular-nums"
              >
                {t.home.between80And150}
              </button>
              <button
                type="button"
                onClick={() => navigate('/cars?priceMin=150000&priceMax=250000')}
                className="min-h-[40px] px-3.5 rounded-xl bg-muted hover:bg-brand-primary hover:text-brand-secondary text-sm font-semibold text-ink transition-colors cursor-pointer tabular-nums"
              >
                {t.home.between150And250}
              </button>
              <button
                type="button"
                onClick={() => navigate('/cars?priceMin=250000')}
                className="min-h-[40px] px-3.5 rounded-xl bg-muted hover:bg-brand-primary hover:text-brand-secondary text-sm font-semibold text-ink transition-colors cursor-pointer tabular-nums"
              >
                {t.home.over250k}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Listings Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl sm:text-2xl font-extrabold text-ink">
            {t.home.latestTitle}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/cars')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-secondary hover:text-brand-primary-hover transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{t.home.viewAll}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="bg-card rounded-2xl border border-hairline p-10 text-center space-y-3">
            <p className="text-base font-semibold text-ink">{t.listings.noResults}</p>
            <button
              type="button"
              onClick={() => navigate('/post')}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-brand-primary text-brand-secondary font-bold text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.hero.postCta}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((listing) => (
              <CarCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {/* How El Hamza Auto Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-card rounded-2xl border border-hairline p-6 sm:p-8">
          <h2 className="text-xl sm:text-2xl font-extrabold text-ink mb-6">
            {t.home.howTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-hairline">
            <div className="pt-4 md:pt-0 md:pe-6 first:pt-0">
              <h3 className="text-base font-bold text-ink mb-2">{t.home.step1Title}</h3>
              <p className="text-sm text-ink-muted leading-relaxed">{t.home.step1Desc}</p>
            </div>
            <div className="pt-4 md:pt-0 md:px-6">
              <h3 className="text-base font-bold text-ink mb-2">{t.home.step2Title}</h3>
              <p className="text-sm text-ink-muted leading-relaxed">{t.home.step2Desc}</p>
            </div>
            <div className="pt-4 md:pt-0 md:ps-6">
              <h3 className="text-base font-bold text-ink mb-2">{t.home.step3Title}</h3>
              <p className="text-sm text-ink-muted leading-relaxed">{t.home.step3Desc}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { Car, Clock, MapPin } from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CarListing } from '../types/listing';
import {
  formatNumber,
  formatPriceMAD,
  getCityLabel,
  getDaysRemaining,
} from '../utils/format';

interface CarCardProps {
  listing: CarListing;
  layout?: 'grid' | 'list';
}

export function CarCard({ listing, layout = 'grid' }: CarCardProps) {
  const { lang, t, navigate } = useApp();
  const [imgError, setImgError] = useState(false);

  const coverUrl =
    listing.images?.[listing.cover_index] || listing.images?.[0] || '';
  const daysLeft = getDaysRemaining(listing.expires_at);

  const daysLabel =
    daysLeft <= 0
      ? t.listings.expiresToday
      : daysLeft === 1
      ? t.listings.oneDayLeft
      : t.listings.daysLeft.replace('{days}', String(daysLeft));

  const handleOpen = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(`/cars/${listing.id}`);
  };

  if (layout === 'list') {
    return (
      <a
        href={`/cars/${listing.id}`}
        onClick={handleOpen}
        className="group flex flex-col sm:flex-row bg-card rounded-2xl border border-hairline overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-primary"
      >
        <div className="relative w-full sm:w-64 md:w-72 aspect-[4/3] sm:aspect-auto sm:h-48 bg-muted shrink-0 overflow-hidden">
          {coverUrl && !imgError ? (
            <img
              src={coverUrl}
              alt={listing.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-muted text-ink-subtle gap-2 p-4">
              <Car className="w-8 h-8" />
              <span className="text-xs font-medium text-center">{listing.title}</span>
            </div>
          )}
          {listing.is_featured && (
            <span className="absolute top-2.5 start-2.5 bg-brand-primary text-brand-secondary text-xs font-bold px-2.5 py-1 rounded-lg shadow-sm">
              {t.listings.featuredBadge}
            </span>
          )}
        </div>

        <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base sm:text-lg font-bold text-ink group-hover:text-brand-primary-hover transition-colors line-clamp-1">
                {listing.title}
              </h3>
              <span className="text-base sm:text-lg font-extrabold text-brand-secondary tabular-nums whitespace-nowrap shrink-0">
                {formatPriceMAD(listing.price_mad, lang)}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-ink-muted tabular-nums">
              <span>{listing.year}</span>
              <span aria-hidden="true">·</span>
              <span>
                {formatNumber(listing.mileage_km)} {t.listings.km}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.fuels[listing.fuel]}</span>
              <span aria-hidden="true">·</span>
              <span>{t.gearboxes[listing.gearbox]}</span>
            </div>

            {listing.description && (
              <p className="mt-2.5 text-sm text-ink-muted line-clamp-2 leading-relaxed">
                {listing.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              <MapPin className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
              {getCityLabel(listing.city, lang)}
            </span>
            <span
              className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                daysLeft <= 2 ? 'text-brand-accent' : 'text-ink-muted'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              {daysLabel}
            </span>
          </div>
        </div>
      </a>
    );
  }

  return (
    <a
      href={`/cars/${listing.id}`}
      onClick={handleOpen}
      className="group flex flex-col bg-card rounded-2xl border border-hairline overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-primary"
    >
      <div className="relative aspect-[4/3] w-full bg-muted overflow-hidden">
        {coverUrl && !imgError ? (
          <img
            src={coverUrl}
            alt={listing.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-muted text-ink-subtle gap-2 p-4">
            <Car className="w-9 h-9" />
            <span className="text-xs font-medium text-center">{listing.title}</span>
          </div>
        )}

        {listing.is_featured && (
          <span className="absolute top-3 start-3 bg-brand-primary text-brand-secondary text-xs font-bold px-2.5 py-1 rounded-lg shadow-sm">
            {t.listings.featuredBadge}
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-ink group-hover:text-brand-primary-hover transition-colors line-clamp-1">
            {listing.title}
          </h3>
          <div className="mt-1 text-lg font-extrabold text-brand-secondary tabular-nums">
            {formatPriceMAD(listing.price_mad, lang)}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-muted tabular-nums">
            <span>{listing.year}</span>
            <span aria-hidden="true">·</span>
            <span>
              {formatNumber(listing.mileage_km)} {t.listings.km}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.fuels[listing.fuel]}</span>
            <span aria-hidden="true">·</span>
            <span>{t.gearboxes[listing.gearbox]}</span>
          </div>
        </div>

        <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 font-medium text-ink truncate">
            <MapPin className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
            {getCityLabel(listing.city, lang)}
          </span>
          <span
            className={`inline-flex items-center gap-1 font-medium tabular-nums shrink-0 ${
              daysLeft <= 2 ? 'text-brand-accent' : 'text-ink-muted'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            {daysLabel}
          </span>
        </div>
      </div>
    </a>
  );
}

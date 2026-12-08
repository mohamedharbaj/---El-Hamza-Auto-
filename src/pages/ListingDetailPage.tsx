import {
  ArrowLeft,
  ArrowRight,
  Car,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  User,
  X,
  ZoomIn,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { CarCard } from '../components/CarCard';
import { useApp } from '../context/AppContext';
import {
  fetchActiveListings,
  fetchListingById,
  reportListing,
  revealListingContact,
} from '../services/listingsService';
import { CarListing, ListingContact, ReportReason } from '../types/listing';
import {
  formatNumber,
  formatPriceMAD,
  getCityLabel,
  getDaysRemaining,
  toWhatsAppNumber,
} from '../utils/format';
import { updateSeoMeta } from '../utils/seo';

export function ListingDetailPage({ listingId }: { listingId: string }) {
  const { lang, t, isRtl, navigate, showToast } = useApp();
  const [listing, setListing] = useState<CarListing | null>(null);
  const [similar, setSimilar] = useState<CarListing[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const [contact, setContact] = useState<ListingContact | null>(null);
  const [loadingContact, setLoadingContact] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('already_sold');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setContact(null);
    setActiveImageIdx(0);

    fetchListingById(listingId)
      .then(async (item) => {
        if (cancelled) return;
        setListing(item);
        if (item) {
          setActiveImageIdx(item.cover_index || 0);
          updateSeoMeta({
            title: `${item.title} — ${formatPriceMAD(item.price_mad, lang)} | ${t.brandName}`,
            description: `${item.title} · ${formatNumber(item.mileage_km)} km · ${getCityLabel(
              item.city,
              lang
            )} · ${item.description.slice(0, 120)}`,
            image: item.images?.[item.cover_index] || item.images?.[0],
          });

          const all = await fetchActiveListings({ sort: 'newest' });
          if (!cancelled) {
            const matches = all
              .filter(
                (other) =>
                  other.id !== item.id &&
                  (other.brand === item.brand ||
                    Math.abs(other.price_mad - item.price_mad) <= 70000)
              )
              .slice(0, 3);
            setSimilar(matches);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setListing(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listingId, lang, t.brandName]);

  const ensureContact = async (): Promise<ListingContact | null> => {
    if (contact) return contact;
    if (!listing) return null;
    setLoadingContact(true);
    try {
      const data = await revealListingContact(listing.id);
      setContact(data);
      return data;
    } catch {
      showToast(t.details.notFound, 'error');
      return null;
    } finally {
      setLoadingContact(false);
    }
  };

  const handleCallClick = async () => {
    const info = await ensureContact();
    if (info) {
      window.location.href = `tel:${info.phone}`;
    }
  };

  const handleWhatsAppClick = async () => {
    const info = await ensureContact();
    if (!info || !listing) return;
    const message = t.details.whatsappPrefill.replace('{title}', listing.title);
    const waPhone = toWhatsAppNumber(info.whatsapp || info.phone);
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(
      `${message}\n${window.location.href}`
    )}`;
    window.location.href = url;
  };

  const handleShare = async () => {
    if (!listing) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: listing.title,
          text: `${listing.title} — ${formatPriceMAD(listing.price_mad, lang)}`,
          url,
        });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(t.details.copied, 'success');
    } catch {
      showToast(url, 'info');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    setSubmittingReport(true);
    try {
      await reportListing(listing.id, reportReason, reportDetails);
      showToast(t.details.reportThanks, 'success');
      setReportOpen(false);
      setReportDetails('');
    } catch {
      showToast(t.details.notFound, 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
        <div className="h-6 bg-muted rounded w-32" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 aspect-[4/3] bg-muted rounded-2xl" />
          <div className="lg:col-span-5 h-80 bg-muted rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <Car className="w-12 h-12 text-ink-subtle mx-auto" />
        <h1 className="text-xl font-bold text-ink">{t.details.notFound}</h1>
        <button
          type="button"
          onClick={() => navigate('/cars')}
          className="min-h-[44px] px-6 rounded-xl bg-brand-primary text-brand-secondary font-bold text-sm cursor-pointer"
        >
          {t.details.backToCars}
        </button>
      </div>
    );
  }

  const images = listing.images?.length ? listing.images : [];
  const currentImg = images[activeImageIdx] || images[0] || '';
  const daysLeft = getDaysRemaining(listing.expires_at);
  const daysLabel =
    daysLeft <= 0
      ? t.listings.expiresToday
      : daysLeft === 1
      ? t.listings.oneDayLeft
      : t.listings.daysLeft.replace('{days}', String(daysLeft));

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const nextImage = () => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      <button
        type="button"
        onClick={() => navigate('/cars')}
        className="inline-flex items-center gap-2 min-h-[40px] text-sm font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
      >
        <BackIcon className="w-4 h-4" />
        <span>{t.details.backToCars}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div
            className="relative aspect-[4/3] w-full bg-brand-secondary rounded-2xl overflow-hidden border border-hairline select-none"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const delta = e.changedTouches[0].clientX - touchStartX.current;
              if (Math.abs(delta) > 40) {
                if (delta > 0) prevImage();
                else nextImage();
              }
              touchStartX.current = null;
            }}
          >
            {currentImg ? (
              <img
                src={currentImg}
                alt={listing.title}
                referrerPolicy="no-referrer"
                onClick={() => setZoomOpen(true)}
                className="w-full h-full object-cover cursor-zoom-in"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/40">
                <Car className="w-16 h-16" />
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  aria-label="Previous photo"
                  className="absolute top-1/2 -translate-y-1/2 start-3 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/55 hover:bg-black/75 text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  aria-label="Next photo"
                  className="absolute top-1/2 -translate-y-1/2 end-3 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/55 hover:bg-black/75 text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {currentImg && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom photo"
                className="absolute bottom-3 end-3 min-h-[40px] min-w-[40px] px-3 flex items-center gap-1.5 rounded-xl bg-black/60 text-white text-xs font-medium cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
                {images.length > 0 && (
                  <span className="tabular-nums">
                    {activeImageIdx + 1}/{images.length}
                  </span>
                )}
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                    idx === activeImageIdx
                      ? 'border-brand-primary ring-2 ring-brand-primary/30'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${listing.title} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Description */}
          <div className="bg-card rounded-2xl border border-hairline p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-bold text-ink">{t.details.description}</h2>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed whitespace-pre-line">
              {listing.description || '—'}
            </p>
          </div>
        </div>

        {/* Right: Contiguous Purchase / Contact Module + Specs */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
          <div className="bg-card rounded-2xl border border-hairline p-5 sm:p-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin className="w-3.5 h-3.5" />
                  {getCityLabel(listing.city, lang)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                    daysLeft <= 2 ? 'text-brand-accent' : 'text-ink-muted'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {t.details.expiresIn}: {daysLabel}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink text-balance">
                {listing.title}
              </h1>

              <div className="text-2xl sm:text-3xl font-extrabold text-brand-secondary tabular-nums">
                {formatPriceMAD(listing.price_mad, lang)}
              </div>
            </div>

            {/* Seller Contact Actions (Phone hidden from initial DOM until clicked) */}
            <div className="pt-4 border-t border-hairline space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-2 font-semibold text-ink">
                  <User className="w-4 h-4 text-ink-subtle" />
                  {listing.seller_name}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  {listing.views_count} {t.details.views}
                </span>
              </div>

              {contact ? (
                <a
                  href={`tel:${contact.phone}`}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-extrabold text-base flex items-center justify-center gap-2 transition-colors tabular-nums"
                >
                  <Phone className="w-5 h-5" />
                  <span dir="ltr">{contact.phone}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={loadingContact}
                  onClick={handleCallClick}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Phone className="w-5 h-5" />
                  <span>{t.details.revealPhone}</span>
                </button>
              )}

              <button
                type="button"
                disabled={loadingContact}
                onClick={handleWhatsAppClick}
                className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-5 h-5" />
                <span>{t.details.whatsappSeller}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleShare}
                  className="min-h-[42px] px-3 rounded-xl bg-muted hover:bg-hairline text-ink text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{t.details.share}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="min-h-[42px] px-3 rounded-xl bg-muted hover:bg-brand-accent-soft text-ink-muted hover:text-brand-accent text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  <span>{t.details.reportAd}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Specifications Table */}
          <div className="bg-card rounded-2xl border border-hairline p-5 sm:p-6">
            <h2 className="text-base font-bold text-ink mb-4">{t.details.specifications}</h2>
            <dl className="divide-y divide-hairline text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-muted">{t.details.year}</dt>
                <dd className="font-semibold text-ink tabular-nums">{listing.year}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-muted">{t.details.mileage}</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatNumber(listing.mileage_km)} {t.listings.km}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-muted">{t.details.fuel}</dt>
                <dd className="font-semibold text-ink">{t.fuels[listing.fuel]}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-muted">{t.details.gearbox}</dt>
                <dd className="font-semibold text-ink">{t.gearboxes[listing.gearbox]}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-muted">{t.details.condition}</dt>
                <dd className="font-semibold text-ink">{t.conditions[listing.condition]}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-muted">{t.details.owners}</dt>
                <dd className="font-semibold text-ink tabular-nums">{listing.owners_count}</dd>
              </div>
              {listing.color && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-ink-muted">{t.details.color}</dt>
                  <dd className="font-semibold text-ink">{listing.color}</dd>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-muted">{t.details.city}</dt>
                <dd className="font-semibold text-ink">{getCityLabel(listing.city, lang)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Similar Cars */}
      {similar.length > 0 && (
        <section className="pt-6 border-t border-hairline space-y-5">
          <h2 className="text-xl font-extrabold text-ink">{t.details.similarCars}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similar.map((item) => (
              <CarCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Zoom Lightbox */}
      {zoomOpen && currentImg && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-4 end-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/15 text-white cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={currentImg}
            alt={listing.title}
            className="max-h-[90vh] max-w-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Report Ad Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-hairline max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{t.details.reportTitle}</h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1.5">
                  {t.details.reportReason}
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-muted border border-hairline text-sm text-ink"
                >
                  <option value="already_sold">{t.details.reasons.already_sold}</option>
                  <option value="fake_price">{t.details.reasons.fake_price}</option>
                  <option value="spam">{t.details.reasons.spam}</option>
                  <option value="wrong_info">{t.details.reasons.wrong_info}</option>
                  <option value="other">{t.details.reasons.other}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1.5">
                  {t.details.reportDetails}
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full p-3 rounded-xl bg-muted border border-hairline text-sm text-ink"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReport}
                className="w-full min-h-[44px] rounded-xl bg-brand-accent text-white font-bold text-sm cursor-pointer disabled:opacity-60"
              >
                {t.details.reportSubmit}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

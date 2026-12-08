import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ImagePlus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CAR_BRANDS, CAR_BRANDS_MODELS, CAR_COLORS, MOROCCAN_CITIES } from '../data/morocco';
import { createListing, uploadCarImages } from '../services/listingsService';
import { ConditionType, FuelType, GearboxType } from '../types/listing';
import { isValidMoroccanPhone } from '../utils/format';
import { CompressedImageResult, compressImageFile } from '../utils/imageCompressor';
import { updateSeoMeta } from '../utils/seo';

export function PostAdPage() {
  const { lang, t, navigate, showToast } = useApp();

  React.useEffect(() => {
    updateSeoMeta({
      title: `${t.post.title} | ${t.brandName}`,
      description: t.post.subtitle,
    });
  }, [t]);

  // Seller Info
  const [sellerName, setSellerName] = useState('');
  const [city, setCity] = useState('Casablanca');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  // Car Info
  const [brand, setBrand] = useState('Dacia');
  const [model, setModel] = useState('Logan');
  const [customModel, setCustomModel] = useState('');
  const [year, setYear] = useState(2020);
  const [priceMad, setPriceMad] = useState('');
  const [mileageKm, setMileageKm] = useState('');
  const [fuel, setFuel] = useState<FuelType>('diesel');
  const [gearbox, setGearbox] = useState<GearboxType>('manual');
  const [color, setColor] = useState('White');
  const [ownersCount, setOwnersCount] = useState(1);
  const [condition, setCondition] = useState<ConditionType>('good');
  const [description, setDescription] = useState('');

  // Honeypot anti-spam field
  const [honeypot, setHoneypot] = useState('');

  // Photos
  const [photos, setPhotos] = useState<CompressedImageResult[]>([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [compressing, setCompressing] = useState(false);
  const [draggingOver, setDraggingOver] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdResult, setCreatedResult] = useState<{
    id: string;
    secretCode: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const modelsForBrand = CAR_BRANDS_MODELS[brand] || [];

  const completionPercent = useMemo(() => {
    let score = 0;
    if (sellerName.trim().length >= 2) score += 15;
    if (isValidMoroccanPhone(phone)) score += 20;
    if (brand && (brand === 'Other' ? customModel.trim() : model)) score += 15;
    if (Number(priceMad) >= 5000) score += 20;
    if (mileageKm !== '') score += 10;
    if (description.trim().length >= 10) score += 10;
    if (photos.length > 0) score += 10;
    return Math.min(100, score);
  }, [sellerName, phone, brand, model, customModel, priceMad, mileageKm, description, photos.length]);

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remainingSlots = 8 - photos.length;
    if (remainingSlots <= 0) return;

    const selected = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, remainingSlots);

    if (selected.length === 0) return;

    setCompressing(true);
    try {
      const compressed = await Promise.all(selected.map(compressImageFile));
      setPhotos((prev) => [...prev, ...compressed].slice(0, 8));
    } catch {
      showToast('Image error', 'error');
    } finally {
      setCompressing(false);
    }
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
    if (coverIndex === index) setCoverIndex(target);
    else if (coverIndex === target) setCoverIndex(index);
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    if (coverIndex === index) setCoverIndex(0);
    else if (coverIndex > index) setCoverIndex((prev) => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Silent bot trap
    if (honeypot.trim() !== '') {
      setCreatedResult({ id: 'ok', secretCode: '000000' });
      return;
    }

    const chosenModel = brand === 'Other' ? customModel.trim() : model;
    if (!sellerName.trim() || !city || !brand || !chosenModel) {
      setErrorMsg(t.post.errors.required);
      return;
    }

    if (!isValidMoroccanPhone(phone)) {
      setErrorMsg(t.post.errors.invalidPhone);
      return;
    }

    if (whatsapp.trim() && !isValidMoroccanPhone(whatsapp)) {
      setErrorMsg(t.post.errors.invalidWhatsapp);
      return;
    }

    const numericPrice = Number(priceMad);
    if (!numericPrice || numericPrice < 5000) {
      setErrorMsg(t.post.errors.priceInvalid);
      return;
    }

    setSubmitting(true);
    try {
      const imageUrls = photos.length > 0 ? await uploadCarImages(photos) : [];
      const res = await createListing({
        brand,
        model: chosenModel,
        year,
        price_mad: numericPrice,
        mileage_km: Number(mileageKm) || 0,
        fuel,
        gearbox,
        color,
        owners_count: ownersCount,
        condition,
        description,
        city,
        seller_name: sellerName,
        phone,
        whatsapp,
        images: imageUrls,
        cover_index: coverIndex,
      });
      setCreatedResult({ id: res.id, secretCode: res.secretCode });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('MAX_ADS_REACHED')) setErrorMsg(t.post.errors.maxAds);
      else if (msg.includes('RATE_LIMITED')) setErrorMsg(t.post.errors.rateLimit);
      else if (msg.includes('INVALID_PHONE')) setErrorMsg(t.post.errors.invalidPhone);
      else setErrorMsg(msg || t.post.errors.required);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdResult) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-card rounded-2xl border border-hairline p-6 sm:p-8 text-center space-y-6 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <Check className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-ink">{t.post.successTitle}</h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              {t.post.successSubtitle}
            </p>
          </div>

          <div className="bg-brand-secondary text-white rounded-2xl p-5 space-y-3">
            <div
              dir="ltr"
              className="text-3xl sm:text-4xl font-mono font-bold tracking-[0.25em] text-brand-primary tabular-nums"
            >
              {createdResult.secretCode}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(createdResult.secretCode);
                setCopiedCode(true);
                showToast(t.post.codeCopied, 'success');
              }}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {copiedCode ? <Check className="w-4 h-4 text-brand-primary" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? t.post.codeCopied : t.post.copyCode}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/cars/${createdResult.id}`)}
              className="min-h-[46px] px-5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-bold text-sm cursor-pointer"
            >
              {t.post.viewAd}
            </button>
            <button
              type="button"
              onClick={() => navigate('/manage')}
              className="min-h-[46px] px-5 rounded-xl bg-muted hover:bg-hairline text-ink font-bold text-sm cursor-pointer"
            >
              {t.post.goManage}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">{t.post.title}</h1>
        <p className="text-sm sm:text-base text-ink-muted">{t.post.subtitle}</p>
      </div>

      {/* Live Progress Feel */}
      <div className="bg-card rounded-2xl border border-hairline p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
          <span>{t.post.progressLabel}</span>
          <span className="tabular-nums text-brand-secondary">{completionPercent}%</span>
        </div>
        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-primary transition-all duration-300"
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Honeypot hidden from real users */}
        <input
          type="text"
          name="website_url"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        {/* Section 1: Seller Info */}
        <section className="bg-card rounded-2xl border border-hairline p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink">{t.post.sec1}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.sellerName} *
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.city} *
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
              >
                {MOROCCAN_CITIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c[lang]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.phone} *
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                placeholder="0612345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink tabular-nums focus:outline-none focus:border-brand-primary"
              />
              <p className="mt-1 text-[11px] text-ink-subtle">{t.post.phoneHint}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.whatsapp}
              </label>
              <input
                type="tel"
                dir="ltr"
                placeholder="0612345678"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink tabular-nums focus:outline-none focus:border-brand-primary"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Car Info */}
        <section className="bg-card rounded-2xl border border-hairline p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink">{t.post.sec2}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.brand} *
              </label>
              <select
                value={brand}
                onChange={(e) => {
                  const next = e.target.value;
                  setBrand(next);
                  const list = CAR_BRANDS_MODELS[next] || [];
                  setModel(list[0] || '');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
              >
                {CAR_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.model} *
              </label>
              {brand === 'Other' ? (
                <input
                  type="text"
                  required
                  value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  placeholder={t.post.customModel}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
                />
              ) : (
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
                >
                  {modelsForBrand.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.year} *
              </label>
              <input
                type="number"
                required
                min={1975}
                max={2027}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink tabular-nums focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.price} *
              </label>
              <input
                type="number"
                required
                min={5000}
                step={500}
                placeholder="95000"
                value={priceMad}
                onChange={(e) => setPriceMad(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink tabular-nums focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.mileage} *
              </label>
              <input
                type="number"
                required
                min={0}
                step={1000}
                placeholder="85000"
                value={mileageKm}
                onChange={(e) => setMileageKm(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink tabular-nums focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.fuel} *
              </label>
              <select
                value={fuel}
                onChange={(e) => setFuel(e.target.value as FuelType)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
              >
                <option value="diesel">{t.fuels.diesel}</option>
                <option value="petrol">{t.fuels.petrol}</option>
                <option value="hybrid">{t.fuels.hybrid}</option>
                <option value="electric">{t.fuels.electric}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.gearbox} *
              </label>
              <select
                value={gearbox}
                onChange={(e) => setGearbox(e.target.value as GearboxType)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
              >
                <option value="manual">{t.gearboxes.manual}</option>
                <option value="automatic">{t.gearboxes.automatic}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.color}
              </label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
              >
                {CAR_COLORS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c[lang]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.owners}
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={ownersCount}
                onChange={(e) => setOwnersCount(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink tabular-nums focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.post.condition}
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ConditionType)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
              >
                <option value="excellent">{t.conditions.excellent}</option>
                <option value="good">{t.conditions.good}</option>
                <option value="fair">{t.conditions.fair}</option>
                <option value="new">{t.conditions.new}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1.5">
              {t.post.description}
            </label>
            <textarea
              rows={4}
              maxLength={3000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
            />
          </div>
        </section>

        {/* Section 3: Photo Upload (Max 8, WebP compression, reorder & cover select) */}
        <section className="bg-card rounded-2xl border border-hairline p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink">{t.post.sec3}</h2>
            <span className="text-xs font-bold text-ink-muted tabular-nums">
              {photos.length} / 8
            </span>
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingOver(true);
            }}
            onDragLeave={() => setDraggingOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDraggingOver(false);
              processFiles(e.dataTransfer.files);
            }}
            className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
              draggingOver
                ? 'border-brand-primary bg-brand-primary-soft'
                : 'border-hairline hover:border-brand-primary bg-muted/50'
            }`}
          >
            {compressing ? (
              <Upload className="w-7 h-7 text-brand-primary animate-bounce" />
            ) : (
              <ImagePlus className="w-7 h-7 text-ink-muted" />
            )}
            <span className="text-sm font-medium text-ink">
              {compressing ? t.post.compressing : t.post.uploadHint}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={photos.length >= 8 || compressing}
              onChange={(e) => processFiles(e.target.files)}
              className="hidden"
            />
          </label>

          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {photos.map((photo, idx) => (
                <div
                  key={photo.fileName + idx}
                  className={`relative rounded-xl overflow-hidden border-2 bg-muted ${
                    coverIndex === idx ? 'border-brand-primary' : 'border-hairline'
                  }`}
                >
                  <img
                    src={photo.previewUrl}
                    alt={`Upload ${idx + 1}`}
                    className="w-full aspect-[4/3] object-cover"
                  />

                  {coverIndex === idx && (
                    <span className="absolute top-1.5 start-1.5 bg-brand-primary text-brand-secondary text-[10px] font-bold px-2 py-0.5 rounded-md">
                      {t.post.coverLabel}
                    </span>
                  )}

                  <div className="p-1.5 flex items-center justify-between gap-1 bg-card border-t border-hairline">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => movePhoto(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move left"
                        className="p-1.5 rounded-lg hover:bg-muted disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePhoto(idx, 1)}
                        disabled={idx === photos.length - 1}
                        aria-label="Move right"
                        className="p-1.5 rounded-lg hover:bg-muted disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setCoverIndex(idx)}
                        title={t.post.setCover}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          coverIndex === idx
                            ? 'text-brand-primary-hover'
                            : 'text-ink-subtle hover:bg-muted'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        aria-label="Remove"
                        className="p-1.5 rounded-lg text-brand-accent hover:bg-brand-accent-soft cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-brand-accent-soft border border-brand-accent/30 text-sm font-semibold text-brand-accent">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || compressing}
          className="w-full min-h-[52px] rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-extrabold text-base shadow-md transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting ? t.post.submitting : t.post.submitBtn}
        </button>
      </form>
    </div>
  );
}

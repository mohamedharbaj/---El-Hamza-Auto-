import { KeyRound, RefreshCw, Save, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CAR_COLORS, MOROCCAN_CITIES } from '../data/morocco';
import {
  manageDeleteListing,
  manageFindListings,
  manageRenewListing,
  manageUpdateListing,
} from '../services/listingsService';
import { CarListing, ConditionType } from '../types/listing';
import { formatPriceMAD, getDaysRemaining } from '../utils/format';
import { updateSeoMeta } from '../utils/seo';

export function ManageAdPage() {
  const { lang, t, showToast } = useApp();

  const [phone, setPhone] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [ads, setAds] = useState<CarListing[]>([]);

  useEffect(() => {
    updateSeoMeta({
      title: `${t.manage.title} | ${t.brandName}`,
      description: t.manage.subtitle,
    });
  }, [t]);

  const handleFind = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSearched(false);
    try {
      const results = await manageFindListings(phone, secretCode);
      setAds(results);
      setSearched(true);
    } catch {
      showToast(t.manage.notFound, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">{t.manage.title}</h1>
        <p className="text-sm sm:text-base text-ink-muted">{t.manage.subtitle}</p>
      </div>

      <form
        onSubmit={handleFind}
        className="bg-card rounded-2xl border border-hairline p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-bold text-ink-muted mb-1.5">
            {t.manage.phone}
          </label>
          <input
            type="tel"
            required
            dir="ltr"
            placeholder="0612345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm tabular-nums text-ink focus:outline-none focus:border-brand-primary"
          />
        </div>

        <div className="sm:col-span-4">
          <label className="block text-xs font-bold text-ink-muted mb-1.5">
            {t.manage.secretCode}
          </label>
          <input
            type="text"
            required
            dir="ltr"
            maxLength={6}
            placeholder="123456"
            value={secretCode}
            onChange={(e) => setSecretCode(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm font-mono tabular-nums text-ink focus:outline-none focus:border-brand-primary"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] px-4 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{t.manage.findBtn}</span>
          </button>
        </div>
      </form>

      {searched && ads.length === 0 && (
        <div className="bg-card rounded-2xl border border-hairline p-8 text-center text-sm font-semibold text-ink-muted">
          {t.manage.notFound}
        </div>
      )}

      <div className="space-y-6">
        {ads.map((ad) => (
          <ManageAdEditor
            key={ad.id}
            ad={ad}
            phone={phone}
            secretCode={secretCode}
            lang={lang}
            t={t}
            onUpdated={(updated) =>
              setAds((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
            }
            onDeleted={(id) => setAds((prev) => prev.filter((item) => item.id !== id))}
            showToast={showToast}
          />
        ))}
      </div>
    </div>
  );
}

function ManageAdEditor({
  ad,
  phone,
  secretCode,
  lang,
  t,
  onUpdated,
  onDeleted,
  showToast,
}: {
  ad: CarListing;
  phone: string;
  secretCode: string;
  lang: 'ar' | 'fr' | 'en';
  t: ReturnType<typeof useApp>['t'];
  onUpdated: (ad: CarListing) => void;
  onDeleted: (id: string) => void;
  showToast: ReturnType<typeof useApp>['showToast'];
}) {
  const [priceMad, setPriceMad] = useState(ad.price_mad);
  const [mileageKm, setMileageKm] = useState(ad.mileage_km);
  const [color, setColor] = useState(ad.color);
  const [condition, setCondition] = useState<ConditionType>(ad.condition);
  const [city, setCity] = useState(ad.city);
  const [sellerName, setSellerName] = useState(ad.seller_name);
  const [whatsapp, setWhatsapp] = useState(ad.whatsapp || phone);
  const [description, setDescription] = useState(ad.description);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const daysLeft = getDaysRemaining(ad.expires_at);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await manageUpdateListing(ad.id, phone, secretCode, {
        price_mad: priceMad,
        mileage_km: mileageKm,
        color,
        condition,
        city,
        seller_name: sellerName,
        whatsapp,
        description,
      });
      onUpdated({
        ...ad,
        price_mad: priceMad,
        mileage_km: mileageKm,
        color,
        condition,
        city,
        seller_name: sellerName,
        whatsapp,
        description,
      });
      showToast(t.manage.updatedMsg, 'success');
    } catch {
      showToast(t.manage.notFound, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRenew = async () => {
    setSaving(true);
    try {
      const newExpiry = await manageRenewListing(ad.id, phone, secretCode);
      onUpdated({
        ...ad,
        expires_at: newExpiry,
        renewed_once: true,
        status: 'active',
      });
      showToast(t.manage.renewedMsg, 'success');
    } catch {
      showToast(t.manage.alreadyRenewed, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await manageDeleteListing(ad.id, phone, secretCode);
      onDeleted(ad.id);
      showToast(t.manage.deletedMsg, 'success');
    } catch {
      showToast(t.manage.notFound, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-card rounded-2xl border border-hairline p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-hairline">
        <div>
          <h2 className="text-lg font-extrabold text-ink">{ad.title}</h2>
          <p className="text-sm font-bold text-brand-secondary tabular-nums">
            {formatPriceMAD(ad.price_mad, lang)}
          </p>
        </div>
        <div className="text-xs font-semibold text-ink-muted tabular-nums">
          {daysLeft <= 0
            ? t.listings.expired
            : t.listings.daysLeft.replace('{days}', String(daysLeft))}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              {t.post.price}
            </label>
            <input
              type="number"
              min={5000}
              value={priceMad}
              onChange={(e) => setPriceMad(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              {t.post.mileage}
            </label>
            <input
              type="number"
              min={0}
              value={mileageKm}
              onChange={(e) => setMileageKm(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              {t.post.city}
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm"
            >
              {MOROCCAN_CITIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c[lang]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              {t.post.condition}
            </label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as ConditionType)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm"
            >
              <option value="excellent">{t.conditions.excellent}</option>
              <option value="good">{t.conditions.good}</option>
              <option value="fair">{t.conditions.fair}</option>
              <option value="new">{t.conditions.new}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              {t.post.color}
            </label>
            <select
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm"
            >
              {CAR_COLORS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c[lang]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              {t.post.whatsapp}
            </label>
            <input
              type="tel"
              dir="ltr"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-ink-muted mb-1">
              {t.post.sellerName}
            </label>
            <input
              type="text"
              value={sellerName}
              onChange={(e) => setSellerName(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-muted border border-hairline text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-ink-muted mb-1">
              {t.post.description}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-xl bg-muted border border-hairline text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.manage.editBtn}</span>
          </button>

          <button
            type="button"
            disabled={saving || ad.renewed_once}
            onClick={handleRenew}
            className="min-h-[44px] px-5 rounded-xl bg-brand-secondary text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{ad.renewed_once ? t.manage.alreadyRenewed : t.manage.renewBtn}</span>
          </button>

          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="min-h-[44px] px-4 rounded-xl border border-brand-accent/40 text-brand-accent hover:bg-brand-accent-soft font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.manage.deleteBtn}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-brand-accent-soft px-3 py-2 rounded-xl border border-brand-accent/30">
              <span className="text-xs font-semibold text-brand-accent">
                {t.manage.confirmDelete}
              </span>
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-1 rounded-lg bg-brand-accent text-white text-xs font-bold cursor-pointer"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="px-2 py-1 text-xs font-semibold text-ink-muted cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

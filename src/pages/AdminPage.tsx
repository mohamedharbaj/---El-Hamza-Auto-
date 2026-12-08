import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  adminDeleteExpired,
  adminDeleteListing,
  adminFetchListings,
  adminFetchReports,
  adminResolveReport,
  adminUpdateListing,
  checkAdminConfigured,
  setupAdminPassword,
  verifyAdminPassword,
} from '../services/listingsService';
import { CarListing, ListingReport } from '../types/listing';
import { formatPriceMAD, getCityLabel, getDaysRemaining } from '../utils/format';
import { updateSeoMeta } from '../utils/seo';

export function AdminPage() {
  const { lang, t, showToast } = useApp();

  const [configured, setConfigured] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [authedPassword, setAuthedPassword] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');

  const [listings, setListings] = useState<CarListing[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [tab, setTab] = useState<'ads' | 'reports'>('ads');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    updateSeoMeta({
      title: `${t.admin.title}`,
      description: t.admin.title,
    });
    checkAdminConfigured()
      .then(setConfigured)
      .catch(() => setConfigured(true));
  }, [t.admin.title]);

  const loadAdminData = useCallback(async (pass: string) => {
    setLoadingData(true);
    try {
      const [adsData, reportsData] = await Promise.all([
        adminFetchListings(pass),
        adminFetchReports(pass),
      ]);
      setListings(adsData);
      setReports(reportsData);
    } catch {
      showToast(t.admin.wrongPass, 'error');
    } finally {
      setLoadingData(false);
    }
  }, [showToast, t.admin.wrongPass]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await setupAdminPassword(password);
      setConfigured(true);
      setAuthedPassword(password);
      loadAdminData(password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const ok = await verifyAdminPassword(password);
      if (!ok) {
        setAuthError(t.admin.wrongPass);
        return;
      }
      setAuthedPassword(password);
      loadAdminData(password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error');
    }
  };

  if (configured === null) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-ink-muted">
        ...
      </div>
    );
  }

  if (!authedPassword) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-14">
        <div className="bg-card rounded-2xl border border-hairline p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-brand-secondary text-brand-primary flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-extrabold text-ink">
              {configured ? t.admin.loginTitle : t.admin.setupTitle}
            </h1>
            {!configured && (
              <p className="text-sm text-ink-muted">{t.admin.setupDesc}</p>
            )}
          </div>

          {!configured && isSupabaseConfigured ? (
            <div className="space-y-3 text-sm text-ink-muted" dir="ltr">
              <p>
                Admin password is not set yet. For security it can only be set from the
                Supabase SQL Editor (not from this page). Run:
              </p>
              <pre className="bg-muted border border-hairline rounded-xl p-3 text-xs overflow-x-auto whitespace-pre-wrap text-ink">
{`insert into public.app_settings (key, value)
values ('admin_password_hash', crypt('YOUR_STRONG_PASSWORD', gen_salt('bf')))
on conflict (key) do update set value = excluded.value;`}
              </pre>
              <p>Then reload this page and sign in.</p>
            </div>
          ) : (
          <form onSubmit={configured ? handleLogin : handleSetup} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-ink-muted mb-1.5">
                {t.admin.passwordLabel}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-muted border border-hairline text-sm text-ink focus:outline-none focus:border-brand-primary"
              />
            </div>

            {authError && (
              <p className="text-xs font-semibold text-brand-accent">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-bold text-sm cursor-pointer"
            >
              {t.admin.loginBtn}
            </button>
          </form>
          )}
        </div>
      </div>
    );
  }

  const nowIso = new Date().toISOString();
  const activeCount = listings.filter(
    (l) => l.status === 'active' && l.expires_at > nowIso
  ).length;
  const featuredCount = listings.filter((l) => l.is_featured).length;
  const expiringSoonCount = listings.filter((l) => {
    const days = getDaysRemaining(l.expires_at);
    return l.status === 'active' && days > 0 && days <= 2;
  }).length;
  const openReportsCount = reports.filter((r) => !r.resolved).length;

  const filteredListings = listings.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.seller_name.toLowerCase().includes(q) ||
      (item.phone || '').includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-ink">{t.admin.title}</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={async () => {
              try {
                const removed = await adminDeleteExpired(authedPassword);
                showToast(`${removed} removed`, 'success');
                loadAdminData(authedPassword);
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Error', 'error');
              }
            }}
            className="min-h-[42px] px-4 rounded-xl bg-brand-accent-soft text-brand-accent border border-brand-accent/25 text-xs sm:text-sm font-bold cursor-pointer"
          >
            {t.admin.deleteExpiredBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthedPassword(null);
              setPassword('');
            }}
            className="min-h-[42px] px-4 rounded-xl bg-card border border-hairline text-ink text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.admin.logoutBtn}</span>
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card rounded-2xl border border-hairline p-4">
          <div className="text-xs font-semibold text-ink-muted">{t.admin.statsTotal}</div>
          <div className="mt-1 text-2xl font-extrabold text-ink tabular-nums">{activeCount}</div>
        </div>
        <div className="bg-card rounded-2xl border border-hairline p-4">
          <div className="text-xs font-semibold text-ink-muted">{t.admin.statsFeatured}</div>
          <div className="mt-1 text-2xl font-extrabold text-brand-primary-hover tabular-nums">
            {featuredCount}
          </div>
        </div>
        <div className="bg-card rounded-2xl border border-hairline p-4">
          <div className="text-xs font-semibold text-ink-muted">{t.admin.statsExpiring}</div>
          <div className="mt-1 text-2xl font-extrabold text-ink tabular-nums">
            {expiringSoonCount}
          </div>
        </div>
        <div className="bg-card rounded-2xl border border-hairline p-4">
          <div className="text-xs font-semibold text-ink-muted">{t.admin.statsReports}</div>
          <div className="mt-1 text-2xl font-extrabold text-brand-accent tabular-nums">
            {openReportsCount}
          </div>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex bg-card border border-hairline rounded-xl p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('ads')}
            className={`min-h-[38px] px-4 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
              tab === 'ads' ? 'bg-brand-secondary text-white' : 'text-ink-muted'
            }`}
          >
            {t.admin.allTab} ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`min-h-[38px] px-4 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
              tab === 'reports' ? 'bg-brand-secondary text-white' : 'text-ink-muted'
            }`}
          >
            {t.admin.reportsTab} ({reports.length})
          </button>
        </div>

        {tab === 'ads' && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-ink-subtle absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.hero.searchBtn}
              className="w-full min-h-[42px] ps-9 pe-3 rounded-xl bg-card border border-hairline text-sm"
            />
          </div>
        )}
      </div>

      {loadingData ? (
        <div className="bg-card rounded-2xl border border-hairline p-8 text-center text-sm text-ink-muted">
          ...
        </div>
      ) : tab === 'ads' ? (
        <div className="bg-card rounded-2xl border border-hairline overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-muted text-xs font-bold text-ink-muted border-b border-hairline">
              <tr>
                <th className="p-3.5 text-start">{t.post.brand} / {t.post.model}</th>
                <th className="p-3.5 text-start">{t.post.price}</th>
                <th className="p-3.5 text-start">{t.post.city}</th>
                <th className="p-3.5 text-start">{t.post.phone}</th>
                <th className="p-3.5 text-start">{t.details.expiresIn}</th>
                <th className="p-3.5 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredListings.map((item) => {
                const daysLeft = getDaysRemaining(item.expires_at);
                return (
                  <tr key={item.id} className="hover:bg-muted/40">
                    <td className="p-3.5">
                      <div className="font-bold text-ink">{item.title}</div>
                      <div className="text-xs text-ink-muted">
                        {item.seller_name} · {item.status}
                        {item.is_featured ? ` · ${t.listings.featuredBadge}` : ''}
                      </div>
                    </td>
                    <td className="p-3.5 font-bold tabular-nums whitespace-nowrap">
                      {formatPriceMAD(item.price_mad, lang)}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">{getCityLabel(item.city, lang)}</td>
                    <td className="p-3.5 tabular-nums whitespace-nowrap" dir="ltr">
                      {item.phone || '—'}
                    </td>
                    <td className="p-3.5 tabular-nums whitespace-nowrap">
                      {daysLeft <= 0 ? t.listings.expired : `${daysLeft}d`}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateListing(authedPassword, item.id, {
                              is_featured: !item.is_featured,
                            });
                            loadAdminData(authedPassword);
                          }}
                          title={item.is_featured ? t.admin.unfeature : t.admin.feature}
                          className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            item.is_featured
                              ? 'bg-brand-primary text-brand-secondary'
                              : 'bg-muted text-ink-muted hover:text-ink'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>{item.is_featured ? t.admin.unfeature : t.admin.feature}</span>
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateListing(authedPassword, item.id, {
                              status: item.status === 'active' ? 'hidden' : 'active',
                            });
                            loadAdminData(authedPassword);
                          }}
                          className="min-h-[36px] px-2.5 rounded-lg bg-muted text-ink text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {item.status === 'active' ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>{t.admin.hide}</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>{t.admin.show}</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            await adminDeleteListing(authedPassword, item.id);
                            loadAdminData(authedPassword);
                          }}
                          className="min-h-[36px] px-2.5 rounded-lg bg-brand-accent-soft text-brand-accent text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.admin.delete}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="bg-card rounded-2xl border border-hairline p-8 text-center text-sm text-ink-muted">
              0 {t.admin.reportsTab}
            </div>
          ) : (
            reports.map((report) => (
              <div
                key={report.id}
                className="bg-card rounded-2xl border border-hairline p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="font-bold text-ink">
                    {report.listing_title || report.listing_id}
                  </div>
                  <div className="text-xs font-semibold text-brand-accent">
                    {t.details.reasons[report.reason]}
                  </div>
                  {report.details && (
                    <p className="text-sm text-ink-muted">{report.details}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!report.resolved && (
                    <button
                      type="button"
                      onClick={async () => {
                        await adminResolveReport(authedPassword, report.id);
                        loadAdminData(authedPassword);
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t.admin.resolve}</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

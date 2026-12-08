import { INITIAL_DEMO_LISTINGS, DemoListingRecord } from '../data/demoListings';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  CarListing,
  ListingContact,
  ListingFilters,
  ListingReport,
  NewListingPayload,
  ReportReason,
} from '../types/listing';
import {
  extractStoragePathFromUrl,
  isValidMoroccanPhone,
  normalizeMoroccanPhone,
  sanitizeText,
} from '../utils/format';

const DEMO_STORAGE_KEY = 'elhamza_demo_listings_v1';
const DEMO_REPORTS_KEY = 'elhamza_demo_reports_v1';
const DEMO_ADMIN_HASH_KEY = 'elhamza_demo_admin_hash_v1';
const RATE_LIMIT_KEY = 'elhamza_last_post_ts';

async function sha256Hex(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getDemoListings(): DemoListingRecord[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(INITIAL_DEMO_LISTINGS));
      return INITIAL_DEMO_LISTINGS;
    }
    return JSON.parse(raw) as DemoListingRecord[];
  } catch {
    return INITIAL_DEMO_LISTINGS;
  }
}

function saveDemoListings(items: DemoListingRecord[]): void {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(items));
}

function stripPrivateDemoFields(record: DemoListingRecord): CarListing {
  const { _phone: _p, _whatsapp: _w, _secretCodeHash: _s, ...publicFields } = record;
  return publicFields;
}

export function applyClientFilters(
  items: CarListing[],
  filters: ListingFilters
): CarListing[] {
  let result = [...items];

  if (filters.query && filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    result = result.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }
  if (filters.brand) {
    result = result.filter((item) => item.brand === filters.brand);
  }
  if (filters.model) {
    result = result.filter((item) => item.model === filters.model);
  }
  if (filters.city) {
    result = result.filter((item) => item.city === filters.city);
  }
  if (filters.priceMin !== undefined && filters.priceMin > 0) {
    result = result.filter((item) => item.price_mad >= filters.priceMin!);
  }
  if (filters.priceMax !== undefined && filters.priceMax > 0) {
    result = result.filter((item) => item.price_mad <= filters.priceMax!);
  }
  if (filters.yearMin !== undefined && filters.yearMin > 0) {
    result = result.filter((item) => item.year >= filters.yearMin!);
  }
  if (filters.yearMax !== undefined && filters.yearMax > 0) {
    result = result.filter((item) => item.year <= filters.yearMax!);
  }
  if (filters.fuel) {
    result = result.filter((item) => item.fuel === filters.fuel);
  }
  if (filters.gearbox) {
    result = result.filter((item) => item.gearbox === filters.gearbox);
  }
  if (filters.mileageMax !== undefined && filters.mileageMax > 0) {
    result = result.filter((item) => item.mileage_km <= filters.mileageMax!);
  }

  const sort = filters.sort || 'newest';
  if (sort === 'price_asc') {
    result.sort((a, b) => a.price_mad - b.price_mad);
  } else if (sort === 'price_desc') {
    result.sort((a, b) => b.price_mad - a.price_mad);
  } else {
    result.sort((a, b) => {
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }

  return result;
}

export async function fetchActiveListings(filters: ListingFilters = {}): Promise<CarListing[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('listings')
      .select('*')
      .eq('status', 'active')
      .gt('expires_at', new Date().toISOString());

    if (filters.brand) query = query.eq('brand', filters.brand);
    if (filters.model) query = query.eq('model', filters.model);
    if (filters.city) query = query.eq('city', filters.city);
    if (filters.fuel) query = query.eq('fuel', filters.fuel);
    if (filters.gearbox) query = query.eq('gearbox', filters.gearbox);
    if (filters.priceMin) query = query.gte('price_mad', filters.priceMin);
    if (filters.priceMax) query = query.lte('price_mad', filters.priceMax);
    if (filters.yearMin) query = query.gte('year', filters.yearMin);
    if (filters.yearMax) query = query.lte('year', filters.yearMax);
    if (filters.mileageMax) query = query.lte('mileage_km', filters.mileageMax);

    if (filters.sort === 'price_asc') {
      query = query.order('price_mad', { ascending: true });
    } else if (filters.sort === 'price_desc') {
      query = query.order('price_mad', { ascending: false });
    } else {
      query = query
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const rows = (data || []) as CarListing[];
    if (filters.query && filters.query.trim()) {
      return applyClientFilters(rows, { query: filters.query, sort: filters.sort });
    }
    return rows;
  }

  const nowIso = new Date().toISOString();
  const active = getDemoListings()
    .filter((item) => item.status === 'active' && item.expires_at > nowIso)
    .map(stripPrivateDemoFields);

  return applyClientFilters(active, filters);
}

export async function fetchListingById(id: string): Promise<CarListing | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('id', id)
      .eq('status', 'active')
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (data) {
      supabase.rpc('increment_listing_views', { p_listing_id: id }).then(() => undefined);
    }
    return (data as CarListing) || null;
  }

  const items = getDemoListings();
  const idx = items.findIndex(
    (item) => item.id === id && item.status === 'active' && item.expires_at > new Date().toISOString()
  );
  if (idx === -1) return null;
  items[idx].views_count += 1;
  saveDemoListings(items);
  return stripPrivateDemoFields(items[idx]);
}

export async function revealListingContact(listingId: string): Promise<ListingContact> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('get_listing_contact', {
      p_listing_id: listingId,
    });
    if (error) throw new Error(error.message);
    return data as ListingContact;
  }

  const match = getDemoListings().find((item) => item.id === listingId);
  if (!match) throw new Error('LISTING_NOT_FOUND');
  return {
    phone: match._phone,
    whatsapp: match._whatsapp || match._phone,
  };
}

export async function uploadCarImages(
  files: { blob: Blob; previewUrl: string; fileName: string }[]
): Promise<string[]> {
  if (isSupabaseConfigured && supabase) {
    const uploadedUrls: string[] = [];
    for (const file of files) {
      const storagePath = `uploads/${crypto.randomUUID()}_${file.fileName}`;
      const { error } = await supabase.storage
        .from('car-images')
        .upload(storagePath, file.blob, {
          contentType: file.blob.type || 'image/webp',
          upsert: false,
        });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from('car-images').getPublicUrl(storagePath);
      uploadedUrls.push(data.publicUrl);
    }
    return uploadedUrls;
  }

  return files.map((f) => f.previewUrl);
}

export async function createListing(
  payload: NewListingPayload
): Promise<{ id: string; secretCode: string; expiresAt: string }> {
  const lastPostTs = Number(localStorage.getItem(RATE_LIMIT_KEY) || '0');
  if (Date.now() - lastPostTs < 45_000) {
    throw new Error('RATE_LIMITED');
  }

  const phone = normalizeMoroccanPhone(payload.phone);
  if (!isValidMoroccanPhone(phone)) {
    throw new Error('INVALID_PHONE');
  }

  const whatsapp = payload.whatsapp.trim()
    ? normalizeMoroccanPhone(payload.whatsapp)
    : phone;

  if (!isValidMoroccanPhone(whatsapp)) {
    throw new Error('INVALID_WHATSAPP');
  }

  const secretCode = String(Math.floor(100000 + Math.random() * 900000));

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('create_car_listing', {
      p_brand: sanitizeText(payload.brand, 50),
      p_model: sanitizeText(payload.model, 60),
      p_year: payload.year,
      p_price_mad: payload.price_mad,
      p_mileage_km: payload.mileage_km,
      p_fuel: payload.fuel,
      p_gearbox: payload.gearbox,
      p_color: sanitizeText(payload.color, 30),
      p_owners_count: payload.owners_count,
      p_condition: payload.condition,
      p_description: sanitizeText(payload.description, 3000),
      p_city: sanitizeText(payload.city, 60),
      p_seller_name: sanitizeText(payload.seller_name, 60),
      p_phone: phone,
      p_whatsapp: whatsapp,
      p_images: payload.images.slice(0, 8),
      p_cover_index: payload.cover_index,
      p_secret_code: secretCode,
    });

    if (error) throw new Error(error.message);
    localStorage.setItem(RATE_LIMIT_KEY, String(Date.now()));
    return {
      id: data.id,
      secretCode: data.secret_code,
      expiresAt: data.expires_at,
    };
  }

  // Demo mode enforcement: max 3 active ads per phone
  const nowIso = new Date().toISOString();
  const items = getDemoListings();
  const activeCount = items.filter(
    (item) => item._phone === phone && item.status === 'active' && item.expires_at > nowIso
  ).length;

  if (activeCount >= 3) {
    throw new Error('MAX_ADS_REACHED');
  }

  const id = `ad-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);
  const codeHash = await sha256Hex(secretCode);

  const newRecord: DemoListingRecord = {
    id,
    title: `${sanitizeText(payload.brand, 50)} ${sanitizeText(payload.model, 60)} ${payload.year}`,
    brand: sanitizeText(payload.brand, 50),
    model: sanitizeText(payload.model, 60),
    year: payload.year,
    price_mad: payload.price_mad,
    mileage_km: payload.mileage_km,
    fuel: payload.fuel,
    gearbox: payload.gearbox,
    color: sanitizeText(payload.color, 30),
    owners_count: payload.owners_count,
    condition: payload.condition,
    description: sanitizeText(payload.description, 3000),
    city: sanitizeText(payload.city, 60),
    seller_name: sanitizeText(payload.seller_name, 60),
    images: payload.images.slice(0, 8),
    cover_index: payload.cover_index,
    status: 'active',
    is_featured: false,
    renewed_once: false,
    views_count: 0,
    created_at: createdAt.toISOString(),
    expires_at: expiresAt.toISOString(),
    _phone: phone,
    _whatsapp: whatsapp,
    _secretCodeHash: codeHash,
  };

  saveDemoListings([newRecord, ...items]);
  localStorage.setItem(RATE_LIMIT_KEY, String(Date.now()));

  return {
    id,
    secretCode,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function reportListing(
  listingId: string,
  reason: ReportReason,
  details: string
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('reports').insert({
      listing_id: listingId,
      reason,
      details: sanitizeText(details, 500),
    });
    if (error) throw new Error(error.message);
    return;
  }

  const raw = localStorage.getItem(DEMO_REPORTS_KEY);
  const reports: ListingReport[] = raw ? JSON.parse(raw) : [];
  const listing = getDemoListings().find((l) => l.id === listingId);
  reports.unshift({
    id: crypto.randomUUID(),
    listing_id: listingId,
    listing_title: listing?.title || 'Car Ad',
    reason,
    details: sanitizeText(details, 500),
    resolved: false,
    created_at: new Date().toISOString(),
  });
  localStorage.setItem(DEMO_REPORTS_KEY, JSON.stringify(reports));
}

// ============================================================================
// Seller Self-Service Management (Phone + 6-digit Secret Code)
// ============================================================================

export async function manageFindListings(
  phoneInput: string,
  secretCode: string
): Promise<CarListing[]> {
  const phone = normalizeMoroccanPhone(phoneInput);
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('manage_verify_listing', {
      p_phone: phone,
      p_secret_code: secretCode.trim(),
    });
    if (error) throw new Error(error.message);
    return (data || []) as CarListing[];
  }

  const codeHash = await sha256Hex(secretCode.trim());
  const matches = getDemoListings().filter(
    (item) => item._phone === phone && item._secretCodeHash === codeHash
  );
  return matches.map((m) => ({
    ...stripPrivateDemoFields(m),
    phone: m._phone,
    whatsapp: m._whatsapp,
  }));
}

export async function manageUpdateListing(
  listingId: string,
  phoneInput: string,
  secretCode: string,
  updates: {
    price_mad: number;
    mileage_km: number;
    color: string;
    condition: CarListing['condition'];
    city: string;
    seller_name: string;
    whatsapp: string;
    description: string;
  }
): Promise<void> {
  const phone = normalizeMoroccanPhone(phoneInput);
  const whatsapp = updates.whatsapp.trim()
    ? normalizeMoroccanPhone(updates.whatsapp)
    : phone;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('manage_update_listing', {
      p_listing_id: listingId,
      p_phone: phone,
      p_secret_code: secretCode.trim(),
      p_price_mad: updates.price_mad,
      p_mileage_km: updates.mileage_km,
      p_color: sanitizeText(updates.color, 30),
      p_condition: updates.condition,
      p_city: sanitizeText(updates.city, 60),
      p_seller_name: sanitizeText(updates.seller_name, 60),
      p_whatsapp: whatsapp,
      p_description: sanitizeText(updates.description, 3000),
    });
    if (error) throw new Error(error.message);
    return;
  }

  const codeHash = await sha256Hex(secretCode.trim());
  const items = getDemoListings();
  const idx = items.findIndex(
    (i) => i.id === listingId && i._phone === phone && i._secretCodeHash === codeHash
  );
  if (idx === -1) throw new Error('UNAUTHORIZED');

  items[idx] = {
    ...items[idx],
    price_mad: updates.price_mad,
    mileage_km: updates.mileage_km,
    color: sanitizeText(updates.color, 30),
    condition: updates.condition,
    city: sanitizeText(updates.city, 60),
    seller_name: sanitizeText(updates.seller_name, 60),
    _whatsapp: whatsapp,
    description: sanitizeText(updates.description, 3000),
  };
  saveDemoListings(items);
}

export async function manageRenewListing(
  listingId: string,
  phoneInput: string,
  secretCode: string
): Promise<string> {
  const phone = normalizeMoroccanPhone(phoneInput);
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('manage_renew_listing', {
      p_listing_id: listingId,
      p_phone: phone,
      p_secret_code: secretCode.trim(),
    });
    if (error) throw new Error(error.message);
    return data as string;
  }

  const codeHash = await sha256Hex(secretCode.trim());
  const items = getDemoListings();
  const idx = items.findIndex(
    (i) => i.id === listingId && i._phone === phone && i._secretCodeHash === codeHash
  );
  if (idx === -1) throw new Error('UNAUTHORIZED');
  if (items[idx].renewed_once) throw new Error('ALREADY_RENEWED');

  const baseTime = Math.max(Date.now(), new Date(items[idx].expires_at).getTime());
  const newExpiry = new Date(baseTime + 7 * 24 * 60 * 60 * 1000).toISOString();
  items[idx].expires_at = newExpiry;
  items[idx].renewed_once = true;
  items[idx].status = 'active';
  saveDemoListings(items);
  return newExpiry;
}

export async function manageDeleteListing(
  listingId: string,
  phoneInput: string,
  secretCode: string
): Promise<void> {
  const phone = normalizeMoroccanPhone(phoneInput);
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('manage_delete_listing', {
      p_listing_id: listingId,
      p_phone: phone,
      p_secret_code: secretCode.trim(),
    });
    if (error) throw new Error(error.message);
    await deleteStorageImages((data as string[]) || []);
    return;
  }

  const codeHash = await sha256Hex(secretCode.trim());
  const items = getDemoListings();
  const exists = items.some(
    (i) => i.id === listingId && i._phone === phone && i._secretCodeHash === codeHash
  );
  if (!exists) throw new Error('UNAUTHORIZED');
  saveDemoListings(items.filter((i) => i.id !== listingId));
}

async function deleteStorageImages(urls: string[]): Promise<void> {
  if (!isSupabaseConfigured || !supabase || urls.length === 0) return;
  const paths = urls
    .map(extractStoragePathFromUrl)
    .filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    await supabase.storage.from('car-images').remove(paths);
  }
}

// ============================================================================
// Admin Console Operations
// ============================================================================

export async function checkAdminConfigured(): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('admin_is_configured');
    if (error) throw new Error(error.message);
    return Boolean(data);
  }
  return Boolean(localStorage.getItem(DEMO_ADMIN_HASH_KEY));
}

export async function setupAdminPassword(password: string): Promise<void> {
  if (password.length < 6) throw new Error('PASSWORD_TOO_SHORT');
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('admin_setup_password', {
      p_password: password,
    });
    if (error) throw new Error(error.message);
    return;
  }
  if (localStorage.getItem(DEMO_ADMIN_HASH_KEY)) {
    throw new Error('ADMIN_ALREADY_CONFIGURED');
  }
  localStorage.setItem(DEMO_ADMIN_HASH_KEY, await sha256Hex(password));
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('admin_check_password', {
      p_password: password,
    });
    if (error) throw new Error(error.message);
    return Boolean(data);
  }
  const stored = localStorage.getItem(DEMO_ADMIN_HASH_KEY);
  if (!stored) return false;
  return stored === (await sha256Hex(password));
}

export async function adminFetchListings(password: string): Promise<CarListing[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('admin_get_all_listings', {
      p_password: password,
    });
    if (error) throw new Error(error.message);
    return (data || []) as CarListing[];
  }

  if (!(await verifyAdminPassword(password))) throw new Error('INVALID_ADMIN_PASSWORD');
  const rawReports = localStorage.getItem(DEMO_REPORTS_KEY);
  const reports: ListingReport[] = rawReports ? JSON.parse(rawReports) : [];
  return getDemoListings().map((item) => ({
    ...stripPrivateDemoFields(item),
    phone: item._phone,
    whatsapp: item._whatsapp,
    reports_count: reports.filter((r) => r.listing_id === item.id && !r.resolved).length,
  }));
}

export async function adminUpdateListing(
  password: string,
  listingId: string,
  patch: { status?: CarListing['status']; is_featured?: boolean }
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('admin_update_listing', {
      p_password: password,
      p_listing_id: listingId,
      p_status: patch.status ?? null,
      p_is_featured: patch.is_featured ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  if (!(await verifyAdminPassword(password))) throw new Error('INVALID_ADMIN_PASSWORD');
  const items = getDemoListings();
  const idx = items.findIndex((i) => i.id === listingId);
  if (idx !== -1) {
    if (patch.status !== undefined) items[idx].status = patch.status;
    if (patch.is_featured !== undefined) items[idx].is_featured = patch.is_featured;
    saveDemoListings(items);
  }
}

export async function adminDeleteListing(password: string, listingId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('admin_delete_listing', {
      p_password: password,
      p_listing_id: listingId,
    });
    if (error) throw new Error(error.message);
    await deleteStorageImages((data as string[]) || []);
    return;
  }

  if (!(await verifyAdminPassword(password))) throw new Error('INVALID_ADMIN_PASSWORD');
  saveDemoListings(getDemoListings().filter((i) => i.id !== listingId));
}

export async function adminDeleteExpired(password: string): Promise<number> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('admin_delete_expired', {
      p_password: password,
    });
    if (error) throw new Error(error.message);
    const result = data as { deleted_count: number; image_urls: string[] };
    await deleteStorageImages(result.image_urls || []);
    return result.deleted_count || 0;
  }

  if (!(await verifyAdminPassword(password))) throw new Error('INVALID_ADMIN_PASSWORD');
  const nowIso = new Date().toISOString();
  const items = getDemoListings();
  const active = items.filter((i) => i.expires_at > nowIso);
  const removedCount = items.length - active.length;
  saveDemoListings(active);
  return removedCount;
}

export async function adminFetchReports(password: string): Promise<ListingReport[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('admin_get_reports', {
      p_password: password,
    });
    if (error) throw new Error(error.message);
    return (data || []) as ListingReport[];
  }

  if (!(await verifyAdminPassword(password))) throw new Error('INVALID_ADMIN_PASSWORD');
  const raw = localStorage.getItem(DEMO_REPORTS_KEY);
  return raw ? (JSON.parse(raw) as ListingReport[]) : [];
}

export async function adminResolveReport(password: string, reportId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('admin_resolve_report', {
      p_password: password,
      p_report_id: reportId,
    });
    if (error) throw new Error(error.message);
    return;
  }

  if (!(await verifyAdminPassword(password))) throw new Error('INVALID_ADMIN_PASSWORD');
  const raw = localStorage.getItem(DEMO_REPORTS_KEY);
  const reports: ListingReport[] = raw ? JSON.parse(raw) : [];
  const updated = reports.map((r) => (r.id === reportId ? { ...r, resolved: true } : r));
  localStorage.setItem(DEMO_REPORTS_KEY, JSON.stringify(updated));
}

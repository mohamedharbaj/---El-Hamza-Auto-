export type Language = 'ar' | 'fr' | 'en';

export type FuelType = 'diesel' | 'petrol' | 'hybrid' | 'electric';
export type GearboxType = 'manual' | 'automatic';
export type ConditionType = 'new' | 'excellent' | 'good' | 'fair';
export type ListingStatus = 'active' | 'hidden' | 'expired';
export type ReportReason = 'spam' | 'fake_price' | 'already_sold' | 'wrong_info' | 'other';

export interface CarListing {
  id: string;
  title: string;
  brand: string;
  model: string;
  year: number;
  price_mad: number;
  mileage_km: number;
  fuel: FuelType;
  gearbox: GearboxType;
  color: string;
  owners_count: number;
  condition: ConditionType;
  description: string;
  city: string;
  seller_name: string;
  images: string[];
  cover_index: number;
  status: ListingStatus;
  is_featured: boolean;
  renewed_once: boolean;
  views_count: number;
  created_at: string;
  expires_at: string;
  // Optional fields populated only in Seller Manage / Admin views or on-demand reveal
  phone?: string;
  whatsapp?: string;
  reports_count?: number;
}

export interface ListingContact {
  phone: string;
  whatsapp: string;
}

export interface ListingReport {
  id: string;
  listing_id: string;
  listing_title?: string;
  reason: ReportReason;
  details: string;
  resolved: boolean;
  created_at: string;
}

export interface ListingFilters {
  query?: string;
  brand?: string;
  model?: string;
  city?: string;
  priceMin?: number;
  priceMax?: number;
  yearMin?: number;
  yearMax?: number;
  fuel?: FuelType | '';
  gearbox?: GearboxType | '';
  mileageMax?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc';
}

export interface NewListingPayload {
  brand: string;
  model: string;
  year: number;
  price_mad: number;
  mileage_km: number;
  fuel: FuelType;
  gearbox: GearboxType;
  color: string;
  owners_count: number;
  condition: ConditionType;
  description: string;
  city: string;
  seller_name: string;
  phone: string;
  whatsapp: string;
  images: string[];
  cover_index: number;
}

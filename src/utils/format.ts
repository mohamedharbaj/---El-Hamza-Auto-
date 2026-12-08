import { MOROCCAN_CITIES } from '../data/morocco';
import { Language } from '../types/listing';

export function normalizeMoroccanPhone(input: string): string {
  let digits = (input || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('00212')) {
    digits = '0' + digits.slice(5);
  } else if (digits.startsWith('212')) {
    digits = '0' + digits.slice(3);
  }
  return digits;
}

export function isValidMoroccanPhone(input: string): boolean {
  const normalized = normalizeMoroccanPhone(input);
  return /^(06|07)[0-9]{8}$/.test(normalized);
}

export function toWhatsAppNumber(phone: string): string {
  const normalized = normalizeMoroccanPhone(phone);
  if (/^(06|07)[0-9]{8}$/.test(normalized)) {
    return '212' + normalized.slice(1);
  }
  return normalized;
}

export function formatPriceMAD(price: number, lang: Language): string {
  const formatted = new Intl.NumberFormat('fr-MA').format(Math.round(price));
  if (lang === 'ar') return `${formatted} درهم`;
  return `${formatted} MAD`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('fr-MA').format(value);
}

export function getDaysRemaining(expiresAt: string): number {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function getHoursRemaining(expiresAt: string): number {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (1000 * 60 * 60));
}

export function getCityLabel(cityValue: string, lang: Language): string {
  const match = MOROCCAN_CITIES.find(
    (c) => c.value.toLowerCase() === cityValue.toLowerCase()
  );
  if (!match) return cityValue;
  return match[lang];
}

export function sanitizeText(input: string, maxLength = 2000): string {
  return (input || '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function extractStoragePathFromUrl(url: string): string | null {
  const marker = '/storage/v1/object/public/car-images/';
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(url.slice(idx + marker.length));
}

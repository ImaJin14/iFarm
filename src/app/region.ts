// Countries, currencies, languages and payment methods.
// iFarm is built for farmers anywhere, so everything a farmer sees about money,
// phone numbers, units and dates comes from these tables.

export type Lang = 'en' | 'fr' | 'es' | 'pt' | 'sw' | 'ha';
export type CurrencyCode = 'XAF' | 'USD' | 'EUR' | 'GBP' | 'NGN' | 'KES' | 'INR' | 'BRL';
export type PayMethodId = 'momo' | 'card' | 'paypal' | 'wallet' | 'cash' | 'bank' | 'upi' | 'pix';

export const LANGUAGES: { code: Lang; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português' },
  { code: 'sw', name: 'Kiswahili' },
  { code: 'ha', name: 'Hausa' },
];

export interface Currency {
  code: CurrencyCode;
  label: string;
  /** Number of decimals shown for this currency. */
  decimals: number;
}

export const CURRENCIES: Currency[] = [
  { code: 'XAF', label: 'CFA franc (FCFA)', decimals: 0 },
  { code: 'USD', label: 'US dollar (US$)', decimals: 2 },
  { code: 'EUR', label: 'Euro (€)', decimals: 2 },
  { code: 'GBP', label: 'British pound (£)', decimals: 2 },
  { code: 'NGN', label: 'Naira (₦)', decimals: 0 },
  { code: 'KES', label: 'Kenyan shilling (KSh)', decimals: 0 },
  { code: 'INR', label: 'Indian rupee (₹)', decimals: 0 },
  { code: 'BRL', label: 'Brazilian real (R$)', decimals: 2 },
];

export interface Country {
  iso: string;
  name: string;
  dial: string;
  /** Example local number, shown as the phone field's hint. */
  example: string;
  currency: CurrencyCode;
  timeZone: string;
  /** Mobile money providers that work in this country, if any. */
  momo: string[];
  pay: PayMethodId[];
}

export const COUNTRIES: Country[] = [
  { iso: 'CM', name: 'Cameroon', dial: '+237', example: '6 77 12 34 56', currency: 'XAF', timeZone: 'Africa/Douala', momo: ['MTN MoMo', 'Orange Money'], pay: ['momo', 'card', 'paypal', 'cash'] },
  { iso: 'NG', name: 'Nigeria', dial: '+234', example: '803 123 4567', currency: 'NGN', timeZone: 'Africa/Lagos', momo: ['OPay', 'MTN MoMo'], pay: ['card', 'bank', 'momo', 'cash'] },
  { iso: 'KE', name: 'Kenya', dial: '+254', example: '712 345 678', currency: 'KES', timeZone: 'Africa/Nairobi', momo: ['M-Pesa', 'Airtel Money'], pay: ['momo', 'card', 'cash'] },
  { iso: 'GH', name: 'Ghana', dial: '+233', example: '24 123 4567', currency: 'USD', timeZone: 'Africa/Accra', momo: ['MTN MoMo', 'Telecel Cash', 'AirtelTigo Money'], pay: ['momo', 'card', 'cash'] },
  { iso: 'ZA', name: 'South Africa', dial: '+27', example: '71 123 4567', currency: 'USD', timeZone: 'Africa/Johannesburg', momo: [], pay: ['card', 'bank', 'cash'] },
  { iso: 'US', name: 'United States', dial: '+1', example: '(555) 123-4567', currency: 'USD', timeZone: 'America/New_York', momo: [], pay: ['card', 'paypal', 'wallet', 'cash'] },
  { iso: 'GB', name: 'United Kingdom', dial: '+44', example: '7700 900123', currency: 'GBP', timeZone: 'Europe/London', momo: [], pay: ['card', 'paypal', 'wallet', 'cash'] },
  { iso: 'FR', name: 'France', dial: '+33', example: '6 12 34 56 78', currency: 'EUR', timeZone: 'Europe/Paris', momo: [], pay: ['card', 'paypal', 'wallet', 'bank', 'cash'] },
  { iso: 'IN', name: 'India', dial: '+91', example: '98765 43210', currency: 'INR', timeZone: 'Asia/Kolkata', momo: [], pay: ['upi', 'card', 'cash'] },
  { iso: 'BR', name: 'Brazil', dial: '+55', example: '11 91234-5678', currency: 'BRL', timeZone: 'America/Sao_Paulo', momo: [], pay: ['pix', 'card', 'cash'] },
  { iso: 'ID', name: 'Indonesia', dial: '+62', example: '812 3456 7890', currency: 'USD', timeZone: 'Asia/Jakarta', momo: [], pay: ['card', 'wallet', 'cash'] },
];

export const PAY_METHODS: Record<PayMethodId, { label: string; short: string }> = {
  momo: { label: 'Mobile money', short: 'MOMO' },
  card: { label: 'Card', short: 'CARD' },
  paypal: { label: 'PayPal', short: 'PP' },
  wallet: { label: 'Apple / Google Pay', short: 'PAY' },
  cash: { label: 'Cash on pickup', short: 'CASH' },
  bank: { label: 'Bank transfer', short: 'BANK' },
  upi: { label: 'UPI', short: 'UPI' },
  pix: { label: 'Pix', short: 'PIX' },
};

export const TIME_ZONES = [
  'Africa/Douala', 'Africa/Lagos', 'Africa/Nairobi', 'Africa/Accra', 'Africa/Johannesburg',
  'Europe/London', 'Europe/Paris', 'America/New_York', 'Asia/Kolkata', 'America/Sao_Paulo', 'Asia/Jakarta',
];

export function countryByIso(iso: string): Country {
  return COUNTRIES.find((c) => c.iso === iso) ?? COUNTRIES[0];
}

export function countryByDial(dial: string): Country {
  return COUNTRIES.find((c) => c.dial === dial) ?? COUNTRIES[0];
}

export function currencyOf(code: CurrencyCode): Currency {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR', sw: 'sw-KE', ha: 'ha-NG' };

export function localeOf(lang: Lang): string {
  return LOCALES[lang] ?? 'en-GB';
}

/** Formats an amount in its own currency, e.g. "5,000 FCFA", "US$9.00", "₦6,000". */
export function formatMoney(amount: number, code: CurrencyCode, lang: Lang = 'en'): string {
  const cur = currencyOf(code);
  if (code === 'XAF') {
    return `${formatNumber(amount, lang, 0)} FCFA`;
  }
  try {
    return new Intl.NumberFormat(localeOf(lang), {
      style: 'currency',
      currency: code,
      minimumFractionDigits: amount % 1 === 0 ? 0 : cur.decimals,
      maximumFractionDigits: cur.decimals,
    }).format(amount);
  } catch {
    return `${formatNumber(amount, lang, cur.decimals)} ${code}`;
  }
}

export function formatNumber(n: number, lang: Lang = 'en', maxDecimals = 1): string {
  return new Intl.NumberFormat(localeOf(lang), { maximumFractionDigits: maxDecimals }).format(n);
}

export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';
export type DateFormat = 'dmy' | 'mdy' | 'iso';

export function formatWeight(kg: number, unit: WeightUnit, lang: Lang = 'en'): string {
  return unit === 'kg' ? `${formatNumber(kg, lang)} kg` : `${formatNumber(kg * 2.20462, lang)} lb`;
}

export function formatDistance(km: number, unit: DistanceUnit, lang: Lang = 'en'): string {
  return unit === 'km' ? `${formatNumber(km, lang, 0)} km` : `${formatNumber(km * 0.621371, lang, 0)} mi`;
}

export function formatDate(iso: string, fmt: DateFormat, timeZone?: string): string {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' })
    .formatToParts(d)
    .reduce<Record<string, string>>((acc, p) => ({ ...acc, [p.type]: p.value }), {});
  if (fmt === 'mdy') return `${parts.month}/${parts.day}/${parts.year}`;
  if (fmt === 'iso') return `${parts.year}-${parts.month}-${parts.day}`;
  return `${parts.day}/${parts.month}/${parts.year}`;
}

/** Short, friendly date such as "Sat 5 Dec" in the user's language and time zone. */
export function formatShortDate(iso: string, lang: Lang, timeZone?: string): string {
  return new Intl.DateTimeFormat(localeOf(lang), { timeZone, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));
}

export function formatTime(iso: string, lang: Lang, timeZone?: string): string {
  return new Intl.DateTimeFormat(localeOf(lang), { timeZone, hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

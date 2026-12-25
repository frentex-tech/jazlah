import type { Locale } from '@/site';

type Centre = { latitude: number; longitude: number };

/** Said when the server cannot be asked, for example while the site is being built. */
export const DEFAULT_CITIES: readonly string[] = ['مكة المكرمة', 'الطائف'];

// The dashboard stores a city in Arabic only. One missing here is shown in English pages as it was written.
const KNOWN: { ar: string; short?: string; en: string; at?: Centre }[] = [
  { ar: 'مكة المكرمة', short: 'مكة', en: 'Makkah', at: { latitude: 21.4225, longitude: 39.8262 } },
  { ar: 'المدينة المنورة', short: 'المدينة', en: 'Madinah', at: { latitude: 24.4672, longitude: 39.6112 } },
  { ar: 'الطائف', en: 'Taif', at: { latitude: 21.2703, longitude: 40.4158 } },
  { ar: 'جدة', en: 'Jeddah', at: { latitude: 21.5433, longitude: 39.1728 } },
  { ar: 'الرياض', en: 'Riyadh' },
  { ar: 'الدمام', en: 'Dammam' },
  { ar: 'الخبر', en: 'Khobar' },
  { ar: 'الظهران', en: 'Dhahran' },
  { ar: 'الجبيل', en: 'Jubail' },
  { ar: 'الأحساء', en: 'Al Ahsa' },
  { ar: 'رابغ', en: 'Rabigh' },
  { ar: 'ينبع', en: 'Yanbu' },
  { ar: 'بريدة', en: 'Buraydah' },
  { ar: 'حائل', en: 'Hail' },
  { ar: 'تبوك', en: 'Tabuk' },
  { ar: 'أبها', en: 'Abha' },
  { ar: 'خميس مشيط', en: 'Khamis Mushait' },
  { ar: 'الباحة', en: 'Al Baha' },
  { ar: 'جازان', en: 'Jazan' },
  { ar: 'نجران', en: 'Najran' },
];

/** Where the map opens for a city, when we know it. */
export function cityCentre(city: string): Centre | undefined {
  return KNOWN.find((k) => k.ar === city)?.at;
}

/** A city as the page's language writes it. */
export function cityName(city: string, lang: Locale, short = false): string {
  const known = KNOWN.find((k) => k.ar === city || k.short === city);
  if (!known) return city;
  return lang === 'en' ? known.en : short ? (known.short ?? known.ar) : known.ar;
}

/** "مكة المكرمة والطائف وجدة", "Makkah, Taif and Jeddah". */
export function cityList(cities: readonly string[], lang: Locale, short = false): string {
  const names = cities.map((city) => cityName(city, lang, short));
  if (lang === 'ar') return names.join(' و');
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** Puts today's cities in a sentence: `{cities}` for full names, `{citiesShort}` for the short ones. */
export function withCities(text: string, cities: readonly string[], lang: Locale): string {
  return text
    .replaceAll('{cities}', cityList(cities, lang))
    .replaceAll('{citiesShort}', cityList(cities, lang, true));
}

import type { Locale } from '@/site';

/** Said when the server cannot be asked, for example while the site is being built. */
export const DEFAULT_CITIES: readonly string[] = ['مكة المكرمة', 'الطائف'];

// The dashboard stores a city in Arabic only. One missing here is shown in English pages as it was written.
const KNOWN: { ar: string; short?: string; en: string }[] = [
  { ar: 'مكة المكرمة', short: 'مكة', en: 'Makkah' },
  { ar: 'المدينة المنورة', short: 'المدينة', en: 'Madinah' },
  { ar: 'الطائف', en: 'Taif' },
  { ar: 'جدة', en: 'Jeddah' },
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

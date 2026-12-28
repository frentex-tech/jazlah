/**
 * A whole number of hours with its unit, Latin digits (animals.md C12): Arabic
 * «ساعة», «ساعتين», «3 ساعات» (3–10), «11 ساعة» (11 and up); English «1 hour», «6 hours».
 */
export function hoursText(hours: number, language: 'ar' | 'en'): string {
  if (language === 'en') return hours === 1 ? '1 hour' : `${hours} hours`;
  if (hours === 1) return 'ساعة';
  if (hours === 2) return 'ساعتين';
  return hours <= 10 ? `${hours} ساعات` : `${hours} ساعة`;
}

/** Halalas (integer, VAT included) as the frames show them: «1,180.00 ر.س» / «SAR 1,180.00». */
// Latin digits with a comma for thousands in both languages, as every frame writes amounts («1,180.00 ر.س»).
const amount = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const sar = (halalas: number, locale: string) => {
  const v = amount.format(halalas / 100);
  return locale === 'en' ? `SAR ${v}` : `${v} ر.س`;
};

/** «٤٥٫٥» → «45.5»: the Arabic-Indic digits and decimal separator an Arabic keyboard types. */
export const latinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace('٫', '.');

/** What the admin types in SAR («45», «45.5», «1,000», «٤٥٫٠٠», «١٬٠٠٠») → halalas; null when it is not an amount (0 allowed). */
export function halalasOf(input: string): number | null {
  let s = latinDigits(input.trim());
  // Thousands separators only where they group three digits («1,000.50»), never «1,0».
  if (/^\d{1,3}([,٬]\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/[,٬]/g, '');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

/** Halalas → the SAR text an input shows («4500» → «45.00»). */
export const sarInput = (halalas: number) => (halalas / 100).toFixed(2);

/** Grams as people read a weight (QA U-18): «12.5 كجم» / «12.5 kg» from 1,000 g, «750 جم» / «750 g» below, Latin digits. */
const kilos = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const weight = (grams: number, locale: string) =>
  grams >= 1000 ? `${kilos.format(grams / 1000)} ${locale === 'en' ? 'kg' : 'كجم'}` : `${kilos.format(grams)} ${locale === 'en' ? 'g' : 'جم'}`;

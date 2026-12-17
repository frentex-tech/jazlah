// Match the mobile catalog's formatHalalas and formatWeight.
// Use Latin digits in both directions. Native number inputs cannot accept grouping.
export function formatNumber(
  value: number,
  kind: "amount" | "quantity" | "weight" = "quantity",
) {
  return new Intl.NumberFormat("en-US", {
    useGrouping: kind === "amount",
    minimumFractionDigits: kind === "amount" ? 2 : 0,
    maximumFractionDigits: kind === "amount" ? 2 : kind === "weight" ? 3 : 0,
  }).format(value);
}
export function sar(halalas: number, lang: "ar" | "en") {
  if (!Number.isSafeInteger(halalas))
    throw new RangeError("Expected integer halalas");
  const amount = formatNumber(halalas / 100, "amount");
  return lang === "ar" ? amount + " ر.س" : "SAR " + amount;
}
export function weight(grams: number, units: { kg: string; g: string }) {
  return grams >= 1000
    ? formatNumber(grams / 1000, "weight") + " " + units.kg
    : formatNumber(grams, "weight") + " " + units.g;
}

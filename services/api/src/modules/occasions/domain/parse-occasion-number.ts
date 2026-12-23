const OCCASION_NUMBER = /^(?:OC-?)?(\d{1,9})$/i;

/**
 * The request number in typed search text (`OC-1042`, `oc1042` or `1042`, Latin digits;
 * convert Arabic digits first), or null when the text is not one.
 */
export function parseOccasionNumber(text: string): number | null {
  const match = OCCASION_NUMBER.exec(text.trim());
  return match?.[1] === undefined ? null : Number(match[1]);
}

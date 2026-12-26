const REPORT_NUMBER = /^#?(\d{1,9})$/;

/** The report number in typed search text (`2041` or `#2041`, Latin digits; convert Arabic digits first), or null (contract §5.4). */
export function parseReportNumber(text: string): number | null {
  const match = REPORT_NUMBER.exec(text.trim());
  return match?.[1] === undefined ? null : Number(match[1]);
}

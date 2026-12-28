/** An application number as shown (`V-1042`, vendor-emails.md §1). */
export function formatVendorApplicationNumber(number: number): string {
  return `V-${number}`;
}

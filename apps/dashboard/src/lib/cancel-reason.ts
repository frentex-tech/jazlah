/** The codes the API writes as a cancel reason: the customer's pick (refunds CANCEL_REASONS) and an occasion cancelled with no reason. */
export const CANCEL_CODES = ['occasion_cancelled', 'changed_mind', 'change_address_or_time', 'better_price', 'preparation_delay', 'other'] as const;

/**
 * Splits a cancel reason (QA r4 N-7). The API stores the customer's pick as `code` or `code: their words`; a
 * snake_case code the page has no text for is `system`, never shown raw; anything else is typed text, `code: null`.
 */
export function cancelReason(reason: string): { code: (typeof CANCEL_CODES)[number] | 'system' | null; text: string | null } {
  const m = /^([a-z]+(?:_[a-z]+)*)(?::\s*([\s\S]*))?$/.exec(reason.trim());
  if (!m) return { code: null, text: reason };
  const [, code = '', words] = m;
  const known = (CANCEL_CODES as readonly string[]).includes(code);
  if (!known && !code.includes('_')) return { code: null, text: reason }; // one plain word someone typed
  return { code: known ? (code as (typeof CANCEL_CODES)[number]) : 'system', text: words?.trim() || null };
}

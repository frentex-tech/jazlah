import { compactPhoneInput } from '@common/phone/compact-phone-input';

/**
 * What a search term looks for in E.164 phones (`+9665XXXXXXXX`): its digits, and when
 * they start with the local 0 (`0500`), also the international form (`966500`). Empty
 * when the term has no digits, so a name search matches no phone.
 */
export function phoneSearchParts(term: string): string[] {
  const digits = compactPhoneInput(term).replace(/\D/gu, '');
  if (digits === '') {
    return [];
  }
  return digits.startsWith('0') && digits.length > 1
    ? [digits, `966${digits.slice(1)}`]
    : [digits];
}

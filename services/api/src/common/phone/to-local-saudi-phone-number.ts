import { normalizeSaudiPhoneNumber } from './normalize-saudi-phone-number';

/**
 * A Saudi number in its local form (`0512345678`, `0112345678`), for a file a person
 * reads in a spreadsheet: no leading `+`, so no formula escape. Any other value comes
 * back unchanged (a foreign number keeps its `+`, and the CSV escapes it).
 */
export function toLocalSaudiPhoneNumber(phone: string): string {
  const e164 = normalizeSaudiPhoneNumber(phone);
  return e164 === null ? phone : `0${e164.slice('+966'.length)}`;
}

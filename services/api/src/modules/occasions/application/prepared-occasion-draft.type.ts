import type { Money } from '@common/money/money';
import type { NewOccasionRequestLine } from '../domain/new-occasion-request-line.type';
import type { OccasionAddressSnapshot } from '../domain/occasion-address-snapshot.type';
import type { OccasionSettings } from '../domain/occasion-settings.type';

/** A checked, priced request and the settings it was judged by (`PrepareOccasionDraftUseCase`). */
export type PreparedOccasionDraft = Readonly<{
  /** The lines at their estimate price (`unit` = `estimateUnit`). */
  lines: NewOccasionRequestLine[];
  /** The delivery address snapshot; null for pickup or an estimate without `addressId`. */
  address: OccasionAddressSnapshot | null;
  /** The operations delivery fee for delivery, zero for pickup. */
  delivery: Money;
  settings: OccasionSettings;
}>;

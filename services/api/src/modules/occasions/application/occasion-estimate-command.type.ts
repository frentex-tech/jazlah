import type { OccasionFulfilment } from '../domain/occasion-fulfilment.type';
import type { OccasionWindow } from '../domain/occasion-window.type';
import type { OccasionDraftLineCommand } from './occasion-draft-line-command.type';

/**
 * What `PrepareOccasionDraftUseCase` checks and prices: an `/estimate` body (contract §5.1),
 * where only `lines` is required and a null field is not checked; a `POST` body
 * (`OccasionDraftCommand`) is one with every field sent.
 */
export type OccasionEstimateCommand = Readonly<{
  userId: string;
  typeId: string | null;
  /** The event's Riyadh day, `yyyy-MM-dd`; null: no day check. */
  eventDate: string | null;
  window: OccasionWindow | null;
  fulfilment: OccasionFulfilment;
  /** Delivery only; null: no address check, the delivery fee still counts. */
  addressId: string | null;
  notes: string | null;
  lines: readonly OccasionDraftLineCommand[];
}>;

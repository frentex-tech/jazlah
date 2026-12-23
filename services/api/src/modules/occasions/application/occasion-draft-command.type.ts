import type { OccasionFulfilment } from '../domain/occasion-fulfilment.type';
import type { OccasionWindow } from '../domain/occasion-window.type';
import type { OccasionDraftLineCommand } from './occasion-draft-line-command.type';

/** A `POST /customer/occasions` or `/estimate` body (contract §5.1) by a customer; `notes` null for an estimate. */
export type OccasionDraftCommand = Readonly<{
  userId: string;
  typeId: string;
  hostName: string;
  guestCount: number | null;
  /** The event's Riyadh day, `yyyy-MM-dd`. */
  eventDate: string;
  window: OccasionWindow;
  fulfilment: OccasionFulfilment;
  /** Required for delivery (the DTO checks it); ignored for pickup. */
  addressId: string | null;
  locationNote: string | null;
  notes: string | null;
  lines: readonly OccasionDraftLineCommand[];
}>;

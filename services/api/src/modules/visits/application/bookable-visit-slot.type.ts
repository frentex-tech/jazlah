import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';
import type { VisitSettings } from '../domain/visit-settings.type';
import type { VisitSlot } from '../domain/visit-slot.type';

/** A slot a customer may book now (§5.2), with what the booking copies and checks. */
export type BookableVisitSlot = Readonly<{
  vendor: VendorVisitConfig;
  settings: VisitSettings;
  slot: VisitSlot;
  startsAt: Date;
  endsAt: Date;
}>;

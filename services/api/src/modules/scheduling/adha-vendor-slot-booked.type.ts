/** The carcasses one vendor holds in one Eid al-Adha slot, as the slot's remaining counts them. */
export type AdhaVendorSlotBooked = Readonly<{
  slotId: string;
  vendorId: string;
  carcasses: number;
}>;

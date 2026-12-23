/** The carcasses one vendor's orders hold in one Eid al-Adha slot, for one product. */
export type AdhaSlotLineSum = Readonly<{
  slotId: string;
  vendorId: string;
  productId: string;
  carcasses: number;
}>;

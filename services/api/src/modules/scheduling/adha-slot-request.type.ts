/** One Adha order's place in a slot for its vendor (#131): its whole carcasses. */
export type AdhaSlotRequest = Readonly<{
  slotId: string;
  vendorId: string;
  /** A whole number, one or more. */
  carcasses: number;
}>;

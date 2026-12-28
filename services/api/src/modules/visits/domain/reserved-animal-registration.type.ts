import type { Money } from '@common/money/money';

/** What the vendor enters, and the booking facts, for `ReservedAnimalStateMachine.register`. */
export type ReservedAnimalRegistration = Readonly<{
  bookingId: string;
  vendorId: string;
  userId: string;
  productId: string;
  sizeId: string;
  tagNumber: string;
  weightKg: number | null;
  ageMonths: number | null;
  photoMediaId: string | null;
  agreedPrice: Money;
  deposit: Money;
  /** The booking's `feeCreditHalalas` still free to take (0 when another live animal took it). */
  bookingFeeCredit: Money;
  /** `visits.depositPayHours`, read at registration. */
  depositPayHours: number;
}>;

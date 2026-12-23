/** One slot of a season day for the cart's vendor (adha contract §3.2, §4.3). */
export type CheckoutSlot = Readonly<{
  id: string;
  /** Riyadh `HH:mm`. */
  start: string;
  end: string;
  /** Carcasses the vendor takes in the slot. */
  capacity: number;
  /** capacity − booked, never below 0. */
  remaining: number;
  /** Whether `remaining` covers the cart's carcasses (at least one). */
  isAvailable: boolean;
}>;

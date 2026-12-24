/** One day of the booking horizon (or of the Eid al-Adha season) as the day picker shows it. */
export type CheckoutDay = Readonly<{
  date: string;
  isAvailable: boolean;
  reason:
    | 'PAST_CUTOFF'
    | 'CLOSED'
    | 'FULL'
    | 'OUTSIDE_HORIZON'
    | 'VENDOR_CLOSED'
    | 'CUT_NOT_ALLOWED'
    | 'COOKING_NOT_ALLOWED'
    | 'NOT_SEASON_DAY'
    | null;
  window: Readonly<{ start: string; end: string }> | null;
  /** A season day's name (#131); null for an ordinary day. */
  label: Readonly<{ ar: string; en: string }> | null;
  hijriDay: number | null;
  /** A season day's slots for the cart's store; null for an ordinary day. */
  slots:
    | readonly Readonly<{
        id: string;
        start: string;
        end: string;
        capacity: number;
        remaining: number;
        isAvailable: boolean;
      }>[]
    | null;
}>;

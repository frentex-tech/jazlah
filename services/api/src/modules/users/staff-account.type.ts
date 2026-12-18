/** What the staff pages show of an admin's user: the phone and the last admin sign-in. */
export type StaffAccount = Readonly<{
  /** E.164; null for a deleted account. */
  phone: string | null;
  lastSignInAt: Date | null;
}>;

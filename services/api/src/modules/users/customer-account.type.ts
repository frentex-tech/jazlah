/** A customer's account as admins see it (ADM-API-2): a user never granted staff access. */
export type CustomerAccount = Readonly<{
  id: string;
  /** E.164 (`+9665XXXXXXXX`). */
  phone: string;
  createdAt: Date;
  /** Null while the customer is active. */
  disabledAt: Date | null;
  /** Why an admin blocked them; null while active. */
  disabledReason: string | null;
}>;

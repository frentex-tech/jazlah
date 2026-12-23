/** A request's customer as the admin pages show them. */
export type OccasionCustomer = Readonly<{
  id: string;
  /** Null until the customer gives a name. */
  name: string | null;
  /** E.164; null once the account is deleted. */
  phone: string | null;
}>;

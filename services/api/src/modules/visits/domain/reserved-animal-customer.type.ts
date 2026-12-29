/** The customer an animal is reserved for, as its vendor sees them (animals.md §3.2). */
export type ReservedAnimalCustomer = Readonly<{
  id: string;
  /** Null when the customer set no name. */
  name: string | null;
  /** In full, as for orders; null for an account that has none. */
  phone: string | null;
}>;

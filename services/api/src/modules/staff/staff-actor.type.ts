/** Who makes a staff change, for its audit entry. */
export type StaffActor = Readonly<{
  userId: string;
  /** The request's address. */
  ip: string | null;
}>;

/** A user's access to a kitchen (KIT-API-1), active or not: the admin's kitchen users. */
export type KitchenAccess = Readonly<{
  userId: string;
  kitchenId: string;
  /** The name the admin gave at the invitation. */
  name: string;
  /** E.164. */
  phone: string;
  isActive: boolean;
  lastSignInAt: Date | null;
  invitedAt: Date;
}>;

/** Whose orders an overview reads: one store's, or every order when `vendorId` is undefined. */
export type OrderOverviewScope = Readonly<{ vendorId?: string }>;

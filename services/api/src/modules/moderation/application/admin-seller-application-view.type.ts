import type { AdminSellerApplication } from '../domain/admin-seller-application.type';

/** A seller application with its `allowedActions` (contract §5.2); list item and detail alike. */
export type AdminSellerApplicationView = Readonly<{
  application: AdminSellerApplication;
  allowedActions: readonly ('approve' | 'reject')[];
}>;

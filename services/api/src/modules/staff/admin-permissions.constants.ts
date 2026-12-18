/** What a staff role can be allowed. The owner role has every permission and cannot be changed. */
export const ADMIN_PERMISSIONS = [
  'orders.view',
  'orders.manage',
  'orders.refund',
  'catalog.manage',
  'vendors.manage',
  'customers.view',
  'customers.manage',
  'wallet.adjust',
  'complaints.manage',
  'campaigns.manage',
  'coupons.manage',
  'settings.manage',
  'staff.manage',
  'reports.view',
  'audit.view',
] as const;

/** The admin dashboard areas a role can be allowed (each allows viewing and editing the area). The owner role has every area and cannot be changed. */
export const ADMIN_PERMISSIONS = [
  'overview',
  'orders',
  'vendors',
  'catalog',
  'customers',
  'complaints',
  'delivery',
  'kitchens',
  'finance',
  'stories',
  'loyalty',
  'charity',
  'marketing',
  'staff',
  'audit',
  'settings',
] as const;

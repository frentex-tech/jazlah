import type { ADMIN_PERMISSIONS } from './admin-permissions.constants';

/** One admin dashboard area a staff role can allow. */
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

import type { AdminAccess } from './admin-access.type';

/** Reads what an admin may open, at each request, so a role change applies at once. */
export interface AdminAccessReader {
  /** Null when the user is not an active staff member (never added, or deactivated). */
  accessOf(userId: string): Promise<AdminAccess | null>;
}

import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import type { StaffActor } from './staff-actor.type';

/** The signed-in admin and the request's address, for an audit entry. */
export function toStaffActor(
  user: AuthenticatedUser,
  ip: string | undefined,
): StaffActor {
  return { userId: user.userId, ip: ip ?? null };
}

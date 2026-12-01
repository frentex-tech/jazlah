import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AuthenticatedUser } from './authenticated-user.type';

/**
 * The vendor a signed-in vendor user acts for: the token's organisation. A vendor token
 * always carries one and the organisation status guard refuses one without, so a token
 * without one is a vendor session with no store to act for: PERMISSION_DENIED (403), never
 * a 500.
 */
export function organisationOf(user: AuthenticatedUser): string {
  if (user.organisationId === null) {
    throw new AppError(ErrorCode.PERMISSION_DENIED);
  }
  return user.organisationId;
}

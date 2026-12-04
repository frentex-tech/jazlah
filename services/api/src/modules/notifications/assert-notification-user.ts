import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { User } from '@modules/users';
export function assertNotificationUser(user: User | null): void {
  if (user === null) throw new AppError(ErrorCode.UNAUTHORIZED);
  if (user.disabledAt !== null) throw new AppError(ErrorCode.ACCOUNT_DISABLED);
}

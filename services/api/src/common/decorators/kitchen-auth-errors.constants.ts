import { ErrorCode } from '../errors/error-code.enum';

/** The authentication errors of every kitchen endpoint; ACCOUNT_DISABLED once the access is deactivated (kitchens.md §5.8). */
export const KITCHEN_AUTH_ERRORS = [
  ErrorCode.UNAUTHORIZED,
  ErrorCode.ACCESS_TOKEN_EXPIRED,
  ErrorCode.FORBIDDEN,
  ErrorCode.ACCOUNT_DISABLED,
  ErrorCode.RATE_LIMITED,
] as const;

import { ErrorCode } from '../errors/error-code.enum';

/** The authentication errors of every admin endpoint. */
export const ADMIN_AUTH_ERRORS = [
  ErrorCode.UNAUTHORIZED,
  ErrorCode.ACCESS_TOKEN_EXPIRED,
  ErrorCode.FORBIDDEN,
  ErrorCode.PERMISSION_DENIED,
  ErrorCode.RATE_LIMITED,
] as const;

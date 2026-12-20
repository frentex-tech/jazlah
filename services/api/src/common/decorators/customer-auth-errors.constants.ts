import { ErrorCode } from '../errors/error-code.enum';

/**
 * The authentication errors of every customer endpoint: the token checks, and
 * ACCOUNT_DISABLED from the organisation status guard for a customer an admin blocked.
 */
export const CUSTOMER_AUTH_ERRORS = [
  ErrorCode.UNAUTHORIZED,
  ErrorCode.ACCESS_TOKEN_EXPIRED,
  ErrorCode.FORBIDDEN,
  ErrorCode.ACCOUNT_DISABLED,
  ErrorCode.RATE_LIMITED,
] as const;

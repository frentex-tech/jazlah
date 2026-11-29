import { ErrorCode } from '@common/errors/error-code.enum';

/** The refusals of a coupon code: a cart whose coupon answers one of these has stopped applying it. */
export const COUPON_REFUSAL_CODES: readonly ErrorCode[] = [
  ErrorCode.COUPON_NOT_FOUND,
  ErrorCode.COUPON_EXPIRED,
  ErrorCode.COUPON_NOT_APPLICABLE,
  ErrorCode.COUPON_MIN_ORDER,
  ErrorCode.COUPON_LIMIT_REACHED,
];

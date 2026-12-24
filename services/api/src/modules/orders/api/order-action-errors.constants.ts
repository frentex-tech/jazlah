import { ErrorCode } from '@common/errors/error-code.enum';

/** The errors of every order action route (accept, start preparing, mark ready…), besides the audience's auth errors; mark-ready adds ORDER_READY_BY_KITCHEN (D-4). */
export const ORDER_ACTION_ERRORS = [
  ErrorCode.PERMISSION_DENIED,
  ErrorCode.NOT_FOUND,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.ORDER_TRANSITION_NOT_ALLOWED,
  ErrorCode.OCCASION_BALANCE_UNPAID,
  ErrorCode.ORDER_SHIPMENT_REQUIRED,
  ErrorCode.SLAUGHTER_TIME_REQUIRED,
  ErrorCode.SLAUGHTER_TIME_INVALID,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
] as const;

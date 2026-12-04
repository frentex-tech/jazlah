import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

/** A rejected webhook is never an instruction to change a shipment. */
export function invalidDeliveryWebhook(): AppError {
  return new AppError(ErrorCode.BAD_REQUEST);
}

import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

export function paymentProviderUnavailable(): AppError {
  return new AppError(ErrorCode.SERVICE_UNAVAILABLE);
}

import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

/** TEMP (#150 draft): the answer of a feed port not wired yet; removed with the Unwired* classes. */
export function unwired(): Promise<never> {
  return Promise.reject(new AppError(ErrorCode.NOT_IMPLEMENTED));
}

import { AppError } from '@common/errors/app-error';

/** The code and details of the AppError `work` throws, or null when it succeeds (unit tests only). */
export async function codeOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error instanceof AppError ? [error.code, error.details] : error;
  }
  return null;
}

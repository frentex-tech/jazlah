import { captureException } from '@sentry/node';

/** pino's numeric level for `error`. */
const ERROR_LEVEL = 50;

/**
 * For pino's `hooks.logMethod`: a line at error level or above that carries an Error
 * (as the first argument, or its `err` field, as the request logger writes a 5xx) is
 * sent to Sentry. `captureException` does nothing until `initErrorReporting` started
 * Sentry, so with no DSN this costs one check per error line.
 */
export function reportLoggedError(
  args: readonly unknown[],
  level: number,
  capture: (error: Error) => unknown = captureException,
): void {
  if (level < ERROR_LEVEL) {
    return;
  }
  const [first] = args;
  const error =
    first instanceof Error
      ? first
      : typeof first === 'object' &&
          first !== null &&
          'err' in first &&
          first.err instanceof Error
        ? first.err
        : undefined;
  if (error !== undefined) {
    capture(error);
  }
}

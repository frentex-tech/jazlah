import * as Sentry from '@sentry/node';
import type { Env } from '@config/env.type';

/**
 * Starts Sentry when `SENTRY_DSN` is set. Unset or empty does nothing: monitoring stays
 * off until the owner creates the account (HRD-INF-2, issue #139). Errors reach Sentry
 * from the logger (`reportLoggedError`); no request data, PII or traces are sent.
 * Returns whether it started.
 */
export function initErrorReporting(
  env: Pick<Env, 'SENTRY_DSN' | 'DEPLOYMENT_ENV'>,
  init: (options: Sentry.NodeOptions) => unknown = Sentry.init,
): boolean {
  if (env.SENTRY_DSN === undefined) {
    return false;
  }
  init({
    dsn: env.SENTRY_DSN,
    environment: env.DEPLOYMENT_ENV ?? 'development',
    // Errors only: no user, cookies, headers, bodies or query strings (phones, tokens).
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    tracesSampleRate: 0,
    enableOpenTelemetrySetup: false,
  });
  return true;
}

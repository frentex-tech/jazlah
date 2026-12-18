// Sentry error reporting, off until NEXT_PUBLIC_SENTRY_DSN is set at build time (HRD-INF-2 #139). Unset or empty: the
// SDK is never imported (src/instrumentation*.ts load it on demand), and the CSP stays as it is.

/** Errors only: no user, cookies, headers, bodies or query strings (phones, session tokens), and no tracing. */
export function sentryOptions(dsn: string) {
  return {
    dsn,
    tracesSampleRate: 0,
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
  };
}

/** The ingest origin the browser reports to, for the CSP's connect-src; '' when Sentry is off. */
export function sentryOrigin(dsn: string | undefined): string {
  return dsn ? new URL(dsn).origin : '';
}

import { sentryOptions } from './lib/sentry';

// Browser errors to Sentry only when a DSN was built in; otherwise the SDK is never loaded.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) void import('@sentry/nextjs').then((Sentry) => Sentry.init(sentryOptions(dsn)));

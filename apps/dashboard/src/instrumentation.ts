import type { Instrumentation } from 'next';
import { sentryOptions } from './lib/sentry';

// Server errors to Sentry only when a DSN was built in (src/lib/sentry.ts); otherwise both hooks do nothing.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const on = () => Boolean(dsn) && process.env.NEXT_RUNTIME === 'nodejs';

export async function register() {
  if (on()) (await import('@sentry/nextjs')).init(sentryOptions(dsn!));
}

export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (on()) (await import('@sentry/nextjs')).captureRequestError(...args);
};

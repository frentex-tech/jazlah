import type { NodeOptions } from '@sentry/node';
import { initErrorReporting } from './init-error-reporting';

describe('initErrorReporting', () => {
  it('does nothing without a DSN', () => {
    const init = jest.fn();
    expect(
      initErrorReporting(
        { SENTRY_DSN: undefined, DEPLOYMENT_ENV: 'production' },
        init,
      ),
    ).toBe(false);
    expect(init).not.toHaveBeenCalled();
  });

  it('starts Sentry with the DSN and the deployment, collecting no personal data or traces', () => {
    const init = jest.fn<unknown, [NodeOptions]>();
    const dsn = 'https://key@o1.ingest.sentry.io/1';
    expect(
      initErrorReporting({ SENTRY_DSN: dsn, DEPLOYMENT_ENV: 'staging' }, init),
    ).toBe(true);
    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn,
        environment: 'staging',
        tracesSampleRate: 0,
        enableOpenTelemetrySetup: false,
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: false,
          httpBodies: [],
          urlQueryParams: false,
        },
      }),
    );
  });
});

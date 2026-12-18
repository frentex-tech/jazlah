import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/error_reporting.dart';
import 'package:sentry_flutter/sentry_flutter.dart';

void main() {
  test('an empty DSN runs the app and never starts Sentry', () async {
    var ran = 0;
    var started = false;
    // No SENTRY_DSN is defined in tests, so the default is empty.
    await runWithErrorReporting('prod', () => ran++, init: (_, {appRunner}) async => started = true);
    expect(ran, 1);
    expect(started, isFalse);
  });

  test('a DSN starts Sentry with no personal data or traces, and it runs the app', () async {
    final options = SentryFlutterOptions();
    AppRunner? runner;
    var ran = 0;
    await runWithErrorReporting(
      'staging',
      () => ran++,
      dsn: 'https://key@o1.ingest.sentry.io/1',
      init: (configure, {appRunner}) async {
        await configure(options);
        runner = appRunner;
      },
    );
    expect(options.dsn, 'https://key@o1.ingest.sentry.io/1');
    expect(options.environment, 'staging');
    expect(options.sendDefaultPii, isFalse);
    expect(options.attachScreenshot, isFalse);
    expect(options.enableAutoPerformanceTracing, isFalse);
    expect(options.tracesSampleRate, isNull);
    await runner!();
    expect(ran, 1);
  });
}

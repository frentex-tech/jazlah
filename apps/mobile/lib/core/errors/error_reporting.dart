import 'package:flutter/foundation.dart';
import 'package:sentry_flutter/sentry_flutter.dart';

/// Sentry DSN from `--dart-define-from-file=config/<flavor>.json`. Empty (the default) keeps Sentry off.
const sentryDsn = String.fromEnvironment('SENTRY_DSN');

/// Runs the app, reporting crashes to Sentry only when [dsn] is set (HRD-INF-2, issue #139). Empty runs [appRunner]
/// unchanged and never starts the SDK. No personal data, screenshots or performance traces are sent.
Future<void> runWithErrorReporting(
  String environment,
  AppRunner appRunner, {
  String dsn = sentryDsn,
  @visibleForTesting
  Future<void> Function(FlutterOptionsConfiguration, {AppRunner? appRunner}) init = SentryFlutter.init,
}) async {
  if (dsn.isEmpty) return appRunner();
  await init((options) {
    options
      ..dsn = dsn
      ..environment = environment
      ..sendDefaultPii = false
      ..attachScreenshot = false
      ..attachViewHierarchy = false
      ..enableAutoPerformanceTracing = false
      ..tracesSampleRate = null;
  }, appRunner: appRunner);
}

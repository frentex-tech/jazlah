import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/locale.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fake_api.dart';

/// Pumps a full screen with Riverpod, go_router and the app's localisations on a 390x844 phone.
extension PumpScreen on WidgetTester {
  /// Like [pumpScreen], with [screen] pushed over a root page, so it can pop like in the app.
  Future<ProviderContainer> pumpPushed(
    Widget screen, {
    List<dynamic> overrides = const [],
    Set<Feature> flags = const {},
    Map<String, dynamic> clientSettings = const {},
    String locale = 'ar',
  }) async {
    final c = await pumpScreen(
      Builder(
        builder: (context) => TextButton(onPressed: () => context.push('/pushed'), child: const Text('root')),
      ),
      overrides: overrides,
      flags: flags,
      clientSettings: clientSettings,
      prefs: {'locale': locale, 'onboardingSeen': true},
      routes: [GoRoute(path: '/pushed', builder: (_, _) => screen)],
    );
    await tap(find.text('root'));
    await pumpAndSettle();
    return c;
  }

  Future<ProviderContainer> pumpScreen(
    Widget screen, {
    List<dynamic> overrides = const [],
    Map<String, Object> prefs = const {'locale': 'ar', 'onboardingSeen': true},
    List<RouteBase> routes = const [],
    Set<Feature> flags = const {},
    Map<String, dynamic> clientSettings = const {},
  }) async {
    SharedPreferences.setMockInitialValues(prefs);
    // A guest with no stored tokens, so a screen that asks for the session never reaches the platform channel.
    FlutterSecureStorage.setMockInitialValues({});
    final p = await Prefs.load();
    view
      ..physicalSize = const Size(390, 844)
      ..devicePixelRatio = 1;
    addTearDown(view.reset);
    final container = ProviderContainer(
      overrides: [
        envProvider.overrideWithValue(const Env(Flavor.dev)),
        prefsProvider.overrideWithValue(p),
        // No test reaches the network: an API route not faked by the test answers as before its task lands.
        apiAdapterProvider.overrideWithValue(FakeHttp((_) => notImplemented('test'))),
        // The v1.1 flags: all off (build 4) unless the test turns some on.
        featureFlagsProvider.overrideWith((_) async => flags),
        // The raw client settings (`support` …): none unless the test gives some.
        clientSettingsJsonProvider.overrideWith((_) async => clientSettings),
        // The season's minute re-read would leave a timer pending (adha_domain_test covers it).
        adhaSeasonEveryProvider.overrideWithValue(null),
        ...overrides.cast(),
      ],
    );
    addTearDown(container.dispose);
    final router = GoRouter(
      routes: [
        GoRoute(path: '/', builder: (_, _) => screen),
        ...routes,
        GoRoute(path: '/:rest(.*)', builder: (_, s) => Text('route:${s.matchedLocation}')),
      ],
    );
    await pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: Consumer(
          builder: (context, ref, _) => MaterialApp.router(
            theme: buildJazlahTheme(),
            locale: ref.watch(localeProvider),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            routerConfig: router,
          ),
        ),
      ),
    );
    await pump();
    return container;
  }
}

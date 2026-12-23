import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/presentation/adha_gate.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/home/presentation/home_screen.dart';

import '../../helpers/catalog_fakes.dart';
import '../../helpers/pump_screen.dart';

const _unavailable = 'الخدمة غير متاحة حاليًا';
const _tile = 'موسم الأضحى';
const _banner = 'احجز أضحيتك لعيد الأضحى';

/// The ADH-MOB-1 entry points (adha §1, §3.1): the Services tab and its tile, the home banner and the route gate.
void main() {
  Future<void> settle(WidgetTester t) async {
    await t.pump(const Duration(seconds: 1));
    await t.pump(const Duration(seconds: 1));
  }

  List<dynamic> season({bool active = true}) => [
    adhaRepositoryProvider.overrideWithValue(MockAdhaRepository(active: active, delay: Duration.zero)),
  ];

  Future<void> pump(WidgetTester t, Widget screen, {Set<Feature> flags = const {}, bool active = true}) async {
    await t.pumpScreen(
      screen,
      flags: flags,
      overrides: [
        ...catalogOverrides(FakeCatalog()),
        ...season(active: active),
      ],
    );
    await settle(t);
  }

  const home = MainShell(location: Routes.home, child: HomeScreen());

  group('flags off', () {
    testWidgets('no Services tab, no home banner', (t) async {
      await pump(t, home);
      expect(find.text('الخدمات'), findsNothing);
      expect(find.textContaining(_banner), findsNothing);
      expect(find.text(_tile), findsNothing);
    });

    testWidgets('the Services tab (a deep link) has no Adha tile', (t) async {
      await pump(t, const ServicesTab());
      expect(find.text(_tile), findsNothing);
    });

    testWidgets('the Adha routes show the service unavailable', (t) async {
      await pump(t, const AdhaGate(child: Text('landing')));
      expect(find.text(_unavailable), findsOneWidget);
      expect(find.text('landing'), findsNothing);
    });
  });

  group('adha on, season active', () {
    const on = {Feature.adha};

    testWidgets('the Services tab shows; its first tile opens the season', (t) async {
      await pump(
        t,
        const MainShell(location: Routes.home, child: SizedBox()),
        flags: on,
      );
      expect(find.text('الخدمات'), findsOneWidget);

      await pump(t, const ServicesTab(), flags: {Feature.adha, Feature.kitchens});
      expect(find.text('احجز أضحيتك واختر يوم الذبح'), findsOneWidget);
      expect(t.getTopLeft(find.text(_tile)).dy, lessThan(t.getTopLeft(find.text('الأطباق الجاهزة')).dy));
      await t.tap(find.text(_tile));
      await settle(t);
      expect(find.text('route:${Routes.adha}'), findsOneWidget);
    });

    testWidgets('the home banner opens the season, and stays through a refresh', (t) async {
      await pump(t, home, flags: on);
      expect(find.textContaining(_banner), findsOneWidget);
      expect(find.text('اختر يوم الذبح وطريقة التقطيع ونوصلها لك'), findsOneWidget);

      // App resume reads the season again (≤ 60 s cache); the banner does not blink out meanwhile.
      t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      t.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await t.pump();
      expect(find.textContaining(_banner), findsOneWidget);
      await settle(t);

      await t.tap(find.textContaining(_banner));
      await settle(t);
      expect(find.text('route:${Routes.adha}'), findsOneWidget);
    });

    testWidgets('the gate shows the screen', (t) async {
      await pump(t, const AdhaGate(child: Text('landing')), flags: on);
      expect(find.text('landing'), findsOneWidget);
    });
  });

  group('adha on, season inactive', () {
    const on = {Feature.adha};

    testWidgets('nothing shows: no tab, no banner, the routes are unavailable', (t) async {
      await pump(t, home, flags: on, active: false);
      expect(find.text('الخدمات'), findsNothing);
      expect(find.textContaining(_banner), findsNothing);

      await pump(t, const AdhaGate(child: Text('landing')), flags: on, active: false);
      expect(find.text(_unavailable), findsOneWidget);
    });
  });

  testWidgets('kitchens only: the Services tab as before, no Adha tile', (t) async {
    await pump(t, const ServicesTab(), flags: {Feature.kitchens});
    expect(find.text('الأطباق الجاهزة'), findsOneWidget);
    expect(find.text(_tile), findsNothing);
  });
}

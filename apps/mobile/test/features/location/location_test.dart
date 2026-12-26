import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/home/presentation/home_screen.dart';
import 'package:jazlah/features/location/data/location_repositories.dart';
import 'package:jazlah/features/location/domain/location.dart';
import 'package:jazlah/features/location/presentation/choose_location.dart';
import 'package:jazlah/features/location/presentation/location_providers.dart';
import 'package:jazlah/features/location/presentation/map_picker_screen.dart';
import 'package:jazlah/features/location/presentation/out_of_coverage_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../helpers/pump_screen.dart';

class _RefusingDevice extends MockDeviceLocation {
  _RefusingDevice() : super();

  @override
  Future<LocationAccess> request() async => state = LocationAccess.denied;
}

class _FailingGeocoder extends MockGeocoder {
  @override
  Future<PlaceAddress> reverse(GeoPoint p, String language) => Future.error(StateError('geocoding: OVER_QUERY_LIMIT'));
}

class _FailingCoverage extends MockCoverageRepository {
  @override
  Future<Coverage> check(GeoPoint p) => Future.error(StateError('offline'));
}

/// Covers everywhere and serves the given cities.
class _Cities implements CoverageRepository {
  _Cities(this.names);

  final List<String> names;

  @override
  Future<Coverage> check(GeoPoint p) async => const Coverage(covered: true);

  @override
  Future<List<String>> cities(String language) async => names;
}

/// A coverage check that answers only when the test releases it: for the stale-answer race.
class _SlowCoverage implements CoverageRepository {
  final _answer = Completer<Coverage>();

  @override
  Future<Coverage> check(GeoPoint p) => _answer.future;

  @override
  Future<List<String>> cities(String language) async => const [];

  void answer({required bool covered}) => _answer.complete(Coverage(covered: covered));
}

List<dynamic> _o(DeviceLocation device, {Geocoder? geocoder, CoverageRepository? coverage}) => [
  deviceLocationProvider.overrideWithValue(device),
  geocoderProvider.overrideWithValue(geocoder ?? MockGeocoder()),
  coverageRepositoryProvider.overrideWithValue(coverage ?? MockCoverageRepository()),
  catalogRepositoryProvider.overrideWithValue(MockCatalogRepository()),
];

JButton _button(WidgetTester t, String label) => t.widget<JButton>(find.widgetWithText(JButton, label));

void main() {
  testWidgets('the app explains before asking; refusing falls back to manual selection', (t) async {
    await t.pumpScreen(const MapPickerScreen(), overrides: _o(_RefusingDevice()));
    await t.pump(const Duration(seconds: 1));
    expect(find.text('تحديد موقع التوصيل'), findsOneWidget);
    expect(find.text('إدخال العنوان يدويًا'), findsNothing); // no way to skip the system prompt

    await t.tap(find.text('متابعة'));
    await t.pump(const Duration(seconds: 1));
    expect(find.text('إذن الموقع متوقف'), findsOneWidget);
    expect(find.text('فتح الإعدادات'), findsOneWidget);

    await t.tap(find.text('إدخال العنوان يدويًا'));
    await t.pump(const Duration(seconds: 1));
    expect(find.text('إذن الموقع متوقف'), findsNothing);
    expect(_button(t, 'تأكيد الموقع').onPressed, isNotNull); // the map works without the permission
  });

  testWidgets("the permission ask takes the caller's copy (feed, P4M-7)", (t) async {
    await t.pumpScreen(
      const MapPickerScreen(checkCoverage: false, permissionTitle: 'تحديد موقع العلف', permissionBody: 'نص العلف'),
      overrides: _o(_RefusingDevice()),
    );
    await t.pump(const Duration(seconds: 1));
    expect(find.text('تحديد موقع العلف'), findsOneWidget);
    expect(find.text('نص العلف'), findsOneWidget);
    expect(find.text('تحديد موقع التوصيل'), findsNothing);
  });

  testWidgets('granting the permission moves the map to the current location', (t) async {
    await t.pumpScreen(const MapPickerScreen(), overrides: _o(MockDeviceLocation()));
    await t.pump(const Duration(seconds: 1));
    await t.tap(find.text('متابعة'));
    await t.pump(const Duration(seconds: 2));
    expect(find.text('حي العزيزية، شارع عبدالله عريف'), findsOneWidget);
  });

  testWidgets('the served cities are chips over the map; one tap takes the pin there', (t) async {
    await t.pumpScreen(const MapPickerScreen(initial: GeoPoint(23.2, 45.1)), overrides: _o(MockDeviceLocation()));
    await t.pump(const Duration(seconds: 1));
    expect(find.widgetWithText(JChip, 'مكة المكرمة'), findsOneWidget);
    expect(_button(t, 'تأكيد الموقع').onPressed, isNull); // outside every zone
    await t.tap(find.widgetWithText(JChip, 'الطائف'));
    await t.pump(const Duration(seconds: 2));
    expect(find.textContaining('حي الشهداء'), findsOneWidget);
    expect(_button(t, 'تأكيد الموقع').onPressed, isNotNull); // inside Taif's zone
  });

  testWidgets('a served city the app has no centre for gets no chip', (t) async {
    await t.pumpScreen(
      const MapPickerScreen(initial: GeoPoint(21.4058, 39.8656)),
      overrides: _o(MockDeviceLocation(), coverage: _Cities(['تبوك'])),
    );
    await t.pump(const Duration(seconds: 1));
    expect(find.byType(JChip), findsNothing);
  });

  testWidgets('outside coverage: banner on the map and confirm disabled', (t) async {
    await t.pumpScreen(const MapPickerScreen(initial: GeoPoint(23.2, 45.1)), overrides: _o(MockDeviceLocation()));
    await t.pump(const Duration(seconds: 1));
    expect(find.text('عذرًا، لا نوصّل إلى هذا الموقع حاليًا.'), findsOneWidget);
    expect(_button(t, 'تأكيد الموقع').onPressed, isNull);
  });

  testWidgets('feed mode (P4M-7): feed title and pin, no coverage warning, confirm pops a pushed route', (t) async {
    PickedPlace? picked;
    await t.pumpScreen(
      Builder(
        builder: (context) => TextButton(
          onPressed: () async => picked = await Navigator.of(context).push<PickedPlace>(
            MaterialPageRoute(
              builder: (_) => const MapPickerScreen(
                initial: GeoPoint(23.2, 45.1),
                title: 'موقع العلف',
                pinLabel: 'موقع العلف',
                checkCoverage: false,
              ),
            ),
          ),
          child: const Text('open'),
        ),
      ),
      overrides: _o(MockDeviceLocation()),
    );
    await t.tap(find.text('open'));
    await t.pumpAndSettle(const Duration(seconds: 1));
    expect(find.text('موقع العلف'), findsWidgets);
    expect(find.text('إضافة عنوان'), findsNothing);
    expect(find.text('عذرًا، لا نوصّل إلى هذا الموقع حاليًا.'), findsNothing);
    await t.tap(find.byKey(const Key('confirm')));
    await t.pumpAndSettle();
    expect(picked?.point, const GeoPoint(23.2, 45.1));
  });

  testWidgets('outside coverage: the screen suggests pickup and lists the served cities', (t) async {
    await t.pumpScreen(const OutOfCoverageScreen(point: GeoPoint(23.2, 45.1)), overrides: _o(MockDeviceLocation()));
    await t.pump(const Duration(seconds: 1));
    expect(find.text('خارج نطاق التوصيل'), findsOneWidget);
    expect(find.text('تصفّح واستلم من المتجر'), findsOneWidget);
    expect(find.text('المناطق المتاحة حاليًا: مكة المكرمة، الطائف.'), findsOneWidget);
  });

  testWidgets('an out-of-coverage location shows the pickup banner on home, browsing stays open', (t) async {
    const outside = SelectedLocation(point: GeoPoint(23.2, 45.1), line: 'حي بعيد', covered: false);
    await t.pumpScreen(
      const MainShell(location: '/home', child: HomeScreen()),
      overrides: _o(MockDeviceLocation()),
      prefs: {'locale': 'ar', 'location.selected': '{"lat":23.2,"lng":45.1,"line":"حي بعيد","covered":false}'},
    );
    await t.pump();
    expect(find.text(outside.line), findsOneWidget);
    expect(find.text('خارج نطاق التوصيل: تصفّح واطلب الاستلام من المتجر.'), findsOneWidget);
    await t.pump(const Duration(seconds: 1)); // the start-up re-check (still outside)
    expect(find.text('خارج نطاق التوصيل: تصفّح واطلب الاستلام من المتجر.'), findsOneWidget);
  });

  testWidgets('home re-checks the saved location: a zone added since clears the banner', (t) async {
    await t.pumpScreen(
      const MainShell(location: '/home', child: HomeScreen()),
      overrides: _o(MockDeviceLocation()),
      prefs: {
        'locale': 'ar',
        'location.selected': '{"lat":21.4058,"lng":39.8656,"line":"حي العزيزية","covered":false}',
      },
    );
    await t.pump();
    expect(find.text('خارج نطاق التوصيل: تصفّح واطلب الاستلام من المتجر.'), findsOneWidget);
    await t.pump(const Duration(seconds: 1));
    expect(find.text('خارج نطاق التوصيل: تصفّح واطلب الاستلام من المتجر.'), findsNothing);
  });

  testWidgets('no geocode result is not a dead end: the pin can be confirmed', (t) async {
    await t.pumpScreen(
      const MapPickerScreen(initial: GeoPoint(21.4058, 39.8656)),
      overrides: _o(MockDeviceLocation(), geocoder: _FailingGeocoder()),
    );
    await t.pump(const Duration(seconds: 1));
    expect(find.text('موقع التوصيل'), findsOneWidget);
    expect(_button(t, 'تأكيد الموقع').onPressed, isNotNull);
  });

  testWidgets('a failed coverage check offers retry', (t) async {
    await t.pumpScreen(
      const MapPickerScreen(initial: GeoPoint(21.4058, 39.8656)),
      overrides: _o(MockDeviceLocation(), coverage: _FailingCoverage()),
    );
    await t.pump(const Duration(seconds: 1));
    expect(find.text('إعادة المحاولة'), findsOneWidget);
    expect(find.text('تأكيد الموقع'), findsNothing);
  });

  test('sample addresses only in dev or with mocks; staging and prod without a key type them', () {
    String geocoder(Flavor f) {
      final c = ProviderContainer(overrides: [envProvider.overrideWithValue(Env(f))]);
      addTearDown(c.dispose);
      return c.read(geocoderProvider).runtimeType.toString();
    }

    expect(geocoder(Flavor.dev), 'MockGeocoder');
    expect(geocoder(Flavor.staging), 'NoKeyGeocoder');
    expect(geocoder(Flavor.prod), 'NoKeyGeocoder');
  });

  test('the selected location survives a restart and a sign-out', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await Prefs.load();
    ProviderContainer make() => ProviderContainer(
      overrides: [
        envProvider.overrideWithValue(const Env(Flavor.dev)),
        prefsProvider.overrideWithValue(prefs),
      ],
    );
    final a = make();
    await a
        .read(selectedLocationProvider.notifier)
        .select(const SelectedLocation(point: GeoPoint(24.8, 46.6), line: 'حي الملقا', covered: true));
    a.dispose();
    await prefs.clearAccountData();
    final b = make();
    expect(b.read(selectedLocationProvider)?.line, 'حي الملقا');
    b.dispose();
  });

  testWidgets('outside coverage, picked by hand: the pickup suggestion returns the point', (t) async {
    PickedPlace? picked;
    await t.pumpScreen(
      Builder(
        builder: (context) => TextButton(
          onPressed: () async => picked = await context.push<PickedPlace>('/picker'),
          child: const Text('open'),
        ),
      ),
      overrides: _o(MockDeviceLocation()),
      routes: [
        GoRoute(
          path: '/picker',
          builder: (_, _) => const MapPickerScreen(initial: GeoPoint(23.2, 45.1)),
        ),
      ],
    );
    await t.tap(find.text('open'));
    await t.pumpAndSettle(const Duration(seconds: 1));
    await t.tap(find.text('تصفّح واستلم من المتجر'));
    await t.pumpAndSettle(const Duration(seconds: 1));
    expect(picked, isNotNull);
    expect(picked!.coverage.covered, isFalse);
    expect(picked!.point, const GeoPoint(23.2, 45.1));
  });

  testWidgets('services off: Figma retry, with manual entry as the way out', (t) async {
    await t.pumpScreen(const MapPickerScreen(), overrides: _o(MockDeviceLocation(state: LocationAccess.serviceOff)));
    await t.pump(const Duration(seconds: 1));
    expect(find.text('تعذّر تحديد موقعك'), findsOneWidget);
    expect(find.text('إعادة المحاولة'), findsOneWidget);
    expect(find.text('إدخال العنوان يدويًا'), findsOneWidget);
  });

  testWidgets('current location outside every zone opens the out-of-coverage screen', (t) async {
    await t.pumpScreen(
      const MapPickerScreen(),
      overrides: _o(MockDeviceLocation(state: LocationAccess.granted, position: const GeoPoint(23.2, 45.1))),
    );
    await t.pump(const Duration(seconds: 3));
    await t.pumpAndSettle();
    expect(find.text('route:/location/outside'), findsOneWidget);
  });

  testWidgets('no saved location: the map opens on Makkah, inside a served zone', (t) async {
    await t.pumpScreen(const MapPickerScreen(), overrides: _o(_RefusingDevice()));
    await t.pump(const Duration(seconds: 1));
    await t.tap(find.text('متابعة'));
    await t.pump(const Duration(seconds: 1));
    await t.tap(find.text('إدخال العنوان يدويًا'));
    await t.pump(const Duration(seconds: 1));
    // The default pin (GeoPoint.makkah) is inside the mock's Makkah box: covered, confirm on.
    expect(find.text('عذرًا، لا نوصّل إلى هذا الموقع حاليًا.'), findsNothing);
    expect(_button(t, 'تأكيد الموقع').onPressed, isNotNull);
  });

  testWidgets('«تغيير الموقع» returns to the map with the search ready', (t) async {
    await t.pumpScreen(
      const MapPickerScreen(),
      overrides: _o(MockDeviceLocation(state: LocationAccess.granted, position: const GeoPoint(23.2, 45.1))),
      routes: [
        GoRoute(
          path: '/location/outside',
          builder: (_, s) => OutOfCoverageScreen(point: s.extra! as GeoPoint),
        ),
      ],
    );
    await t.pump(const Duration(seconds: 3)); // locate, check, push
    await t.pump(const Duration(seconds: 1)); // the screen's own check and cities
    expect(find.text('تغيير الموقع'), findsOneWidget);
    await t.tap(find.text('تغيير الموقع'));
    await t.pump(const Duration(seconds: 1));
    // Back on the map: the search took the focus, its active hint is showing.
    expect(find.text('ابحث عن عنوان أو حي'), findsOneWidget);
  });

  testWidgets('the out-of-coverage banner on home offers changing the location', (t) async {
    await t.pumpScreen(
      const MainShell(location: '/home', child: HomeScreen()),
      overrides: _o(MockDeviceLocation()),
      prefs: {'locale': 'ar', 'location.selected': '{"lat":23.2,"lng":45.1,"line":"حي بعيد","covered":false}'},
    );
    await t.pump();
    expect(find.text('تغيير العنوان'), findsOneWidget);
    await t.tap(find.text('تغيير العنوان'));
    await t.pump(const Duration(seconds: 1)); // the push, and the home feed's own timer ends
    expect(find.text('route:/location'), findsOneWidget); // the picker opened
  });

  testWidgets('canceling the picker keeps the previous selection', (t) async {
    final container = await t.pumpScreen(
      Consumer(
        builder: (context, ref, _) =>
            TextButton(onPressed: () => chooseLocation(context, ref), child: const Text('choose')),
      ),
      overrides: _o(MockDeviceLocation()),
      prefs: {
        'locale': 'ar',
        'onboardingSeen': true,
        'location.selected': '{"lat":24.8,"lng":46.6,"line":"حي الملقا","covered":true}',
      },
      routes: [GoRoute(path: '/location', builder: (_, _) => const MapPickerScreen())],
    );
    expect(container.read(selectedLocationProvider)?.line, 'حي الملقا');
    await t.tap(find.text('choose'));
    await t.pumpAndSettle(const Duration(seconds: 1)); // the picker is up (its permission sheet too)
    await t.binding.handlePopRoute(); // the picker's cancel: back with no picked place
    await t.pumpAndSettle(const Duration(seconds: 1));
    expect(find.text('choose'), findsOneWidget); // back at the caller
    final kept = container.read(selectedLocationProvider);
    expect(kept?.line, 'حي الملقا'); // the previous selection stands
    expect(kept?.covered, isTrue);
  });

  test('a coverage answer that lands after a newer selection never overwrites it', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await Prefs.load();
    final slow = _SlowCoverage();
    final c = ProviderContainer(
      overrides: [
        envProvider.overrideWithValue(const Env(Flavor.dev)),
        prefsProvider.overrideWithValue(prefs),
        coverageRepositoryProvider.overrideWithValue(slow),
      ],
    );
    addTearDown(c.dispose);
    final n = c.read(selectedLocationProvider.notifier);
    await n.select(const SelectedLocation(point: GeoPoint(24.8, 46.6), line: 'حي الملقا', covered: true));
    final stale = n.recheck(); // asked against the covered point
    await n.select(const SelectedLocation(point: GeoPoint(23.2, 45.1), line: 'حي بعيد', covered: false));
    slow.answer(covered: true); // the old answer arrives late: it must not flip the newer selection
    await stale;
    expect(c.read(selectedLocationProvider)?.point, const GeoPoint(23.2, 45.1));
    expect(c.read(selectedLocationProvider)?.covered, isFalse);
  });

  testWidgets('allowOutOfCoverage: GPS outside coverage stays on map instead of pushing out-of-coverage', (t) async {
    await t.pumpScreen(
      const MapPickerScreen(allowOutOfCoverage: true),
      overrides: _o(MockDeviceLocation(position: const GeoPoint(23.2, 45.1))),
    );
    await t.pump(const Duration(seconds: 1));
    expect(find.text('route:/location/out-of-coverage'), findsNothing);
    expect(find.byType(MapPickerScreen), findsOneWidget);
  });
}

import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_landing_screen.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/adha/presentation/adha_selection.dart';

import '../../helpers/catalog_fakes.dart';
import '../../helpers/pump_screen.dart';

const Set<Feature> _on = {Feature.adha};

class _Failing extends MockAdhaRepository {
  _Failing() : super(delay: Duration.zero);

  bool fail = true;

  @override
  Future<AdhaSeason?> season() => fail ? Future.error(const ApiError(code: 'UNKNOWN')) : super.season();
}

void main() {
  Future<void> pump(WidgetTester t, DateTime now, {AdhaRepository? repo, Set<Feature> flags = _on}) async {
    await t.pumpScreen(
      const AdhaLandingScreen(),
      flags: flags,
      overrides: [
        ...catalogOverrides(FakeCatalog()),
        adhaRepositoryProvider.overrideWithValue(repo ?? MockAdhaRepository(now: () => now, delay: Duration.zero)),
        adhaClockProvider.overrideWithValue(() => now),
      ],
    );
    await t.pump(const Duration(seconds: 1));
    await t.pump(const Duration(seconds: 1));
  }

  JButton book(WidgetTester t) => t.widget<JButton>(find.widgetWithText(JButton, 'احجز أضحيتك'));
  final iso = find.textContaining(RegExp(r'\d{4}-\d{2}-\d{2}|T\d{2}:'));

  testWidgets('early: hero from the API, the early note, offers from 1,250.00, the CTA opens the first offer', (
    t,
  ) async {
    await pump(t, DateTime.utc(2027, 5));
    expect(find.text('عيد الأضحى 1448'), findsOneWidget);
    expect(find.text('المتوقع الأحد 16 مايو 2027 بحسب الرؤية'), findsOneWidget);
    expect(find.text('الحجز المبكر مفتوح'), findsOneWidget);
    // earlyBookingEndsAt 2027-05-05T20:59:59Z is still the 5th in Riyadh.
    expect(find.text('حتى الأربعاء 5 مايو 2027'), findsOneWidget);
    expect(find.text('خروف نعيمي'), findsOneWidget);
    expect(find.text('من 1,250.00 ر.س · 45 إلى 55 كجم'), findsOneWidget);
    expect(find.text('من 1,100.00 ر.س · 30 إلى 40 كجم'), findsOneWidget);
    expect(iso, findsNothing);

    await t.tap(find.text('احجز أضحيتك'));
    await t.pumpAndSettle();
    expect(find.text('route:${Routes.product('p-falah-adha-naimi')}'), findsOneWidget);
  });

  testWidgets('an offer opens its product page', (t) async {
    await pump(t, DateTime.utc(2027, 5));
    await t.tap(find.text('ماعز بلدي'));
    await t.pumpAndSettle();
    expect(find.text('route:${Routes.product('p-falah-adha-goat')}'), findsOneWidget);
  });

  testWidgets('direct', (t) async {
    await pump(t, DateTime.utc(2027, 5, 10));
    expect(find.text('الحجز متاح'), findsOneWidget);
    expect(find.text('الحجز المبكر مفتوح'), findsNothing);
    expect(book(t).onPressed, isNotNull);
  });

  testWidgets('before opening: «يبدأ الحجز» with the Riyadh day, the CTA and offers disabled', (t) async {
    await pump(t, DateTime.utc(2027, 4, 20));
    // bookingOpensAt 2027-04-25T21:00Z is the 26th in Riyadh.
    expect(find.text('يبدأ الحجز الاثنين 26 أبريل 2027'), findsOneWidget);
    expect(book(t).onPressed, isNull);
    await t.tap(find.text('خروف نعيمي'));
    await t.pumpAndSettle();
    expect(find.textContaining('route:'), findsNothing);
    expect(iso, findsNothing);
  });

  testWidgets('after the last booking day: «انتهى الحجز», the CTA disabled', (t) async {
    await pump(t, DateTime.utc(2027, 5, 20));
    expect(find.text('انتهى الحجز'), findsOneWidget);
    expect(book(t).onPressed, isNull);
  });

  testWidgets('an inactive season: the service-unavailable state, no hero, no CTA', (t) async {
    await pump(t, DateTime.utc(2027, 5), repo: MockAdhaRepository(active: false, delay: Duration.zero));
    expect(find.text('الخدمة غير متاحة حاليًا'), findsOneWidget);
    expect(find.text('عيد الأضحى 1448'), findsNothing);
    expect(find.text('احجز أضحيتك'), findsNothing);
  });

  testWidgets('`adha` off: the service-unavailable state', (t) async {
    await pump(t, DateTime.utc(2027, 5), flags: const {});
    expect(find.text('الخدمة غير متاحة حاليًا'), findsOneWidget);
    expect(find.text('خروف نعيمي'), findsNothing);
  });

  testWidgets('a failed season: the error with a retry', (t) async {
    final repo = _Failing();
    await pump(t, DateTime.utc(2027, 5), repo: repo);
    expect(find.text('تعذّر تحميل الموسم'), findsOneWidget);
    repo.fail = false;
    await t.tap(find.text('إعادة المحاولة'));
    await t.pump(const Duration(seconds: 1));
    await t.pump(const Duration(seconds: 1));
    expect(find.text('عيد الأضحى 1448'), findsOneWidget);
  });
}

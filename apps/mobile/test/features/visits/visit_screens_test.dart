import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/animals/domain/animal.dart' show AnimalStatus;
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart' show DayStrip;
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/visits/data/visits_repository.dart';
import 'package:jazlah/features/visits/domain/visit.dart';
import 'package:jazlah/features/visits/presentation/my_visits_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_booking_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_detail_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_vendors_screen.dart';
import 'package:jazlah/features/visits/presentation/visits_providers.dart';
import 'package:jazlah/features/visits/presentation/visits_widgets.dart';

import '../../helpers/pump_screen.dart';

/// Sunday 2027-01-03 10:00 Riyadh: today shows 16:00 only, the 5th is full, the 8th (a Friday) closed.
final visitsNow = DateTime.utc(2027, 1, 3, 7);

const String _platform = MockVisitsRepository.platformId;
const String _partner = MockVisitsRepository.partnerId;

MockVisitsRepository visitsRepo({bool redirect = false, Duration delay = Duration.zero}) =>
    MockVisitsRepository(now: () => visitsNow, delay: delay, redirectPayments: redirect);

List<dynamic> visitsOverrides(MockVisitsRepository repo) => [
  visitsRepositoryProvider.overrideWithValue(repo),
  visitsClockProvider.overrideWithValue(() => visitsNow),
  paymentMethodsProvider.overrideWith(
    (ref, _) async => const PaymentMethods(
      options: [
        PaymentMethodOption(method: PaymentMethodCode.mada),
        PaymentMethodOption(method: PaymentMethodCode.card),
      ],
    ),
  ),
];

/// A booking on the platform farm, Thursday 2027-01-07 16:00 (more than 24 h away), 2 visitors.
Future<VisitBooking> seedBooking(
  MockVisitsRepository repo, {
  String vendorId = _platform,
  String date = '2027-01-07',
  String start = '16:00',
  String method = PaymentMethodCode.card,
  int visitors = 2,
}) async => (await repo.book(
  vendorId: vendorId,
  date: date,
  start: start,
  visitors: visitors,
  method: method,
  idempotencyKey: 'seed-$vendorId-$date-$start',
)).booking;

class EmptyVisitsRepo extends MockVisitsRepository {
  EmptyVisitsRepo() : super(now: () => visitsNow, delay: Duration.zero);

  @override
  Future<CatalogPage<VisitVendor>> vendors({String? cursor}) async => const CatalogPage([], null);

  @override
  Future<VisitSlots> slots(String vendorId) async {
    final s = await super.slots(vendorId);
    return VisitSlots(
      vendorId: s.vendorId,
      visitFeeHalalas: s.visitFeeHalalas,
      feeCreditAvailable: s.feeCreditAvailable,
      maxVisitorsPerBooking: s.maxVisitorsPerBooking,
      days: [for (final d in s.days) VisitSlotDay(date: d.date, closed: true, slots: const [])],
    );
  }
}

class _SlotFullRepo extends MockVisitsRepository {
  _SlotFullRepo() : super(now: () => visitsNow, delay: Duration.zero);

  @override
  Future<VisitPayResult> book({
    required String vendorId,
    required String date,
    required String start,
    required int visitors,
    required String idempotencyKey,
    String? method,
    String? locale,
  }) async => throw const ApiError(code: 'SLOT_FULL', details: {'remaining': 0});
}

/// The visit with one animal registered from it (animals.md §4.5).
class _WithAnimal extends MockVisitsRepository {
  _WithAnimal() : super(now: () => visitsNow, delay: Duration.zero);

  int reads = 0;

  @override
  Future<VisitBooking> booking(String id) async {
    reads++;
    final b = await super.booking(id);
    return VisitBooking(
      id: b.id,
      number: b.number,
      status: VisitStatus.completed,
      vendorId: b.vendorId,
      vendorName: b.vendorName,
      isPlatform: b.isPlatform,
      date: b.date,
      start: b.start,
      end: b.end,
      startsAt: b.startsAt,
      visitors: b.visitors,
      feeHalalas: b.feeHalalas,
      feeCreditAvailable: b.feeCreditAvailable,
      feeCreditHalalas: b.feeCreditHalalas,
      createdAt: b.createdAt,
      animals: const [
        (
          id: 'a1',
          number: 'AN-000123',
          status: AnimalStatus.reserved,
          tagNumber: 'SA-4471',
          agreedPriceHalalas: 210000,
        ),
      ],
    );
  }
}

void main() {
  bool enabled(WidgetTester t, String label) =>
      t.widget<JButton>(find.widgetWithText(JButton, label)).onPressed != null;

  Future<void> tapText(WidgetTester t, String text) async {
    await t.ensureVisible(find.text(text).last);
    await t.pumpAndSettle();
    await t.tap(find.text(text).last);
    await t.pumpAndSettle();
  }

  group('the farms', () {
    testWidgets('both seeded farms with their fee; a farm opens its booking', (t) async {
      await t.pumpScreen(const VisitVendorsScreen(), overrides: visitsOverrides(visitsRepo()));
      await t.pumpAndSettle();
      expect(find.text('زيارات المزارع'), findsOneWidget);
      expect(find.text('مزرعة الوادي الأخضر'), findsOneWidget);
      expect(find.text('مزارع النخيل'), findsOneWidget);
      expect(find.text('رسوم الزيارة 50.00 ر.س'), findsOneWidget);
      expect(find.text('زيارة مجانية'), findsOneWidget);
      expect(find.text('4.8 · مزرعة معتمدة'), findsOneWidget);
      await tapText(t, 'مزارع النخيل');
      expect(find.text('route:${Routes.visitBook(_partner)}'), findsOneWidget);
    });

    testWidgets('in English', (t) async {
      await t.pumpScreen(
        const VisitVendorsScreen(),
        overrides: visitsOverrides(visitsRepo()),
        prefs: const {'locale': 'en', 'onboardingSeen': true},
      );
      await t.pumpAndSettle();
      expect(find.text('Green Valley Farm'), findsOneWidget);
      expect(find.text('Visit fee 50.00 SAR'), findsOneWidget);
      expect(find.text('Free visit'), findsOneWidget);
    });

    testWidgets('empty', (t) async {
      await t.pumpScreen(const VisitVendorsScreen(), overrides: visitsOverrides(EmptyVisitsRepo()));
      await t.pumpAndSettle();
      expect(find.text('لا توجد مزارع متاحة'), findsOneWidget);
    });

    testWidgets('error', (t) async {
      final repo = visitsRepo()..fail = const ApiError(code: 'INTERNAL');
      await t.pumpScreen(const VisitVendorsScreen(), overrides: visitsOverrides(repo));
      await t.pumpAndSettle();
      expect(find.text('تعذّر تحميل المزارع'), findsOneWidget);
    });
  });

  group('booking', () {
    Future<void> pump(WidgetTester t, MockVisitsRepository repo, {String vendorId = _platform}) async {
      await t.pumpScreen(VisitBookingScreen(vendorId: vendorId), overrides: visitsOverrides(repo));
      await t.pumpAndSettle();
    }

    Future<void> day(WidgetTester t, String n) async {
      // The strip builds its days lazily: scroll it until the day is built and on screen.
      final strip = find.descendant(of: find.byType(DayStrip), matching: find.byType(Scrollable));
      await t.scrollUntilVisible(find.text(n), 72, scrollable: strip);
      await t.pumpAndSettle();
      await t.tap(find.text(n));
      await t.pumpAndSettle();
    }

    testWidgets('no time yet: the CTA is off; a time turns it on', (t) async {
      await pump(t, visitsRepo());
      expect(find.text('حجز زيارة'), findsOneWidget);
      expect(find.text('مزرعة الوادي الأخضر'), findsOneWidget);
      expect(find.text('رسوم الزيارة 50.00 ر.س'), findsOneWidget);
      expect(enabled(t, 'تأكيد الحجز'), isFalse);
      // Today (10:00) still has 16:00 only.
      expect(find.text('8:00 ص'), findsNothing);
      await t.tap(find.text('4:00 م'));
      await t.pumpAndSettle();
      expect(enabled(t, 'تأكيد الحجز'), isTrue);
    });

    testWidgets('a closed day says so', (t) async {
      await pump(t, visitsRepo());
      await day(t, '8');
      expect(find.text('المزرعة مغلقة هذا اليوم'), findsOneWidget);
      expect(enabled(t, 'تأكيد الحجز'), isFalse);
    });

    testWidgets('a full day says so', (t) async {
      await pump(t, visitsRepo());
      await day(t, '5');
      expect(find.text('اكتملت مواعيد هذا اليوم'), findsOneWidget);
      expect(enabled(t, 'تأكيد الحجز'), isFalse);
    });

    testWidgets('a full day in English', (t) async {
      await t.pumpScreen(
        const VisitBookingScreen(vendorId: _platform),
        overrides: visitsOverrides(visitsRepo()),
        prefs: const {'locale': 'en', 'onboardingSeen': true},
      );
      await t.pumpAndSettle();
      await day(t, '5');
      expect(find.text('This day is fully booked'), findsOneWidget);
    });

    testWidgets('a free farm books with no payment sheet and opens the booking', (t) async {
      final repo = visitsRepo();
      await pump(t, repo, vendorId: _partner);
      expect(find.text('الزيارة مجانية'), findsOneWidget);
      await t.tap(find.text('4:00 م'));
      await t.pumpAndSettle();
      await t.tap(find.text('تأكيد الحجز'));
      await t.pumpAndSettle();
      expect(find.text('طريقة دفع الرسوم'), findsNothing);
      expect(find.text('route:${Routes.visit('vb-4821')}'), findsOneWidget);
      expect((await repo.booking('vb-4821')).status, VisitStatus.booked);
    });

    testWidgets('a paid farm asks for the method first', (t) async {
      await pump(t, visitsRepo());
      await t.tap(find.text('4:00 م'));
      await t.pumpAndSettle();
      await t.tap(find.text('تأكيد الحجز'));
      await t.pumpAndSettle();
      expect(find.text('طريقة دفع الرسوم'), findsOneWidget);
      expect(find.text('ادفع 50.00 ر.س'), findsOneWidget);
    });

    testWidgets('SLOT_FULL shows its toast', (t) async {
      await pump(t, _SlotFullRepo(), vendorId: _partner);
      await t.tap(find.text('4:00 م'));
      await t.pumpAndSettle();
      await t.tap(find.text('تأكيد الحجز'));
      await t.pump();
      await t.pump(const Duration(milliseconds: 500));
      expect(find.text('الموعد اكتمل، اختر موعدًا آخر'), findsOneWidget);
      await t.pumpAndSettle(const Duration(seconds: 4));
    });
  });

  group('detail', () {
    Future<List<Uri>> pump(WidgetTester t, MockVisitsRepository repo, String id, {String locale = 'ar'}) async {
      final launched = <Uri>[];
      await t.pumpScreen(
        VisitDetailScreen(id: id),
        overrides: [
          ...visitsOverrides(repo),
          urlLauncherProvider.overrideWithValue((uri) async {
            launched.add(uri);
            return true;
          }),
        ],
        prefs: {'locale': locale, 'onboardingSeen': true},
      );
      t.view.physicalSize = const Size(390, 2000);
      await t.pumpAndSettle();
      return launched;
    }

    testWidgets('the animals reserved on the visit open their pages, and the visit is read again after', (t) async {
      final repo = _WithAnimal();
      final b = await seedBooking(repo);
      await pump(t, repo, b.id);
      expect(find.text('مواشيّ'), findsOneWidget);
      expect(find.text('عربون مستحق'), findsOneWidget);
      expect(find.text('2,100.00 ر.س'), findsOneWidget);
      final reads = repo.reads;
      await t.tap(find.textContaining('SA-4471'));
      await t.pumpAndSettle();
      expect(find.text('route:${Routes.animal('a1')}'), findsOneWidget);
      Navigator.of(t.element(find.text('route:${Routes.animal('a1')}'))).pop();
      await t.pumpAndSettle();
      expect(repo.reads, reads + 1);
    });

    testWidgets('booked: number, status, instructions, call and maps', (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo);
      final launched = await pump(t, repo, b.id);
      expect(find.text('حجز رقم VS-4821'), findsOneWidget);
      expect(find.text('مؤكد'), findsOneWidget);
      expect(find.text('تعليمات الوصول'), findsOneWidget);
      expect(find.text('زائران'), findsOneWidget);
      expect(find.text('الإلغاء بدون استرداد'), findsNothing); // more than 24 h away
      await tapText(t, 'اتصال بالمزرعة');
      expect(launched.single, Uri(scheme: 'tel', path: '+966501112233'));
      await tapText(t, 'فتح الموقع في الخرائط');
      expect(launched.last.toString(), MockVisitsRepository.seededVendors.first.farm!.directionsUrl);
    });

    testWidgets('booked in English', (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo);
      await pump(t, repo, b.id, locale: 'en');
      expect(find.text('Booking VS-4821'), findsOneWidget);
      expect(find.text('Booked'), findsOneWidget);
      expect(find.text('How to get there'), findsOneWidget);
    });

    testWidgets('cancel → confirm → cancelled with the card refund', (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo);
      await pump(t, repo, b.id);
      await tapText(t, 'إلغاء الحجز');
      expect(find.text('إلغاء الزيارة؟'), findsOneWidget);
      expect(find.text('بنرجّع لك رسوم الزيارة 50.00 ر.س كاملة على بطاقتك.'), findsOneWidget);
      await tapText(t, 'إيه، ألغِ');
      expect(find.text('ملغي'), findsOneWidget);
      expect(find.text('سيُعاد مبلغ 50.00 ر.س إلى بطاقتك خلال 3 أيام عمل.'), findsOneWidget);
      expect(find.text('إلغاء الحجز'), findsNothing);
      expect((await repo.booking(b.id)).status, VisitStatus.cancelled);
      await t.pumpAndSettle(const Duration(seconds: 4));
    });

    testWidgets('booked under 24 h: the instructions and the late-cancel warning', (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo, date: '2027-01-03');
      await pump(t, repo, b.id);
      expect(find.text('تعليمات الوصول'), findsOneWidget);
      expect(find.text('الإلغاء بدون استرداد'), findsOneWidget);
      await tapText(t, 'إلغاء الحجز');
      expect(find.text('باقي أقل من 24 ساعة على الزيارة، فما بترجع لك رسوم الزيارة 50.00 ر.س.'), findsOneWidget);
      await tapText(t, 'إيه، ألغِ');
      expect(find.text('لا يوجد استرداد لرسوم الزيارة.'), findsOneWidget);
      await t.pumpAndSettle(const Duration(seconds: 4));
    });

    testWidgets('a free farm with no instructions: the free-cancel note', (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo, vendorId: _partner);
      await pump(t, repo, b.id);
      expect(find.text('تعليمات الوصول'), findsNothing);
      expect(find.text('الإلغاء مجاني'), findsOneWidget);
      // No phone: Directions is the main button.
      expect(find.text('اتصال بالمزرعة'), findsNothing);
      expect(find.text('فتح الموقع في الخرائط'), findsOneWidget);
    });

    testWidgets('checked in: «تم الحضور» with the fee credit', (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo);
      repo.setStatus(b.id, VisitStatus.checkedIn);
      await pump(t, repo, b.id);
      expect(find.text('تم الحضور'), findsWidgets);
      expect(find.text('بتنخصم 50.00 ر.س من سعر الذبيحة اللي حجزتها.'), findsOneWidget);
    });

    testWidgets('completed: «تمت الزيارة»', (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo);
      repo.setStatus(b.id, VisitStatus.completed);
      await pump(t, repo, b.id);
      expect(find.text('تمت الزيارة'), findsWidgets);
      expect(find.text('تم الحضور'), findsNothing);
    });

    testWidgets('pending payment: «إكمال الدفع …»', (t) async {
      final repo = visitsRepo(redirect: true);
      final b = await seedBooking(repo);
      await pump(t, repo, b.id);
      expect(find.text('بانتظار الدفع'), findsOneWidget);
      expect(find.text('إكمال الدفع 50.00 ر.س'), findsOneWidget);
      expect(find.text('أكمل الدفع لتأكيد الحجز'), findsOneWidget);
    });

    testWidgets('expired: «احجز من جديد» opens the farm', (t) async {
      final repo = visitsRepo(redirect: true);
      final b = await seedBooking(repo);
      repo.setStatus(b.id, VisitStatus.expired);
      await pump(t, repo, b.id);
      expect(find.text('انتهت مهلة الدفع'), findsWidgets);
      await tapText(t, 'احجز من جديد');
      expect(find.text('route:${Routes.visitBook(_platform)}'), findsOneWidget);
    });
  });

  group('my visits', () {
    Future<void> pump(WidgetTester t, MockVisitsRepository repo) async {
      await t.pumpScreen(const MyVisitsScreen(), overrides: visitsOverrides(repo));
      await t.pumpAndSettle();
    }

    testWidgets('empty upcoming and past', (t) async {
      await pump(t, visitsRepo());
      expect(find.text('لا توجد زيارات قادمة'), findsOneWidget);
      await t.tap(find.text('السابقة'));
      await t.pumpAndSettle();
      expect(find.text('لا توجد زيارات سابقة'), findsOneWidget);
    });

    testWidgets('upcoming and past tabs; a card opens the booking', (t) async {
      final repo = visitsRepo();
      final soon = await seedBooking(repo, vendorId: _partner, date: '2027-01-04', start: '08:00');
      await seedBooking(repo);
      final gone = await seedBooking(repo, vendorId: _partner, date: '2027-01-10');
      await repo.cancel(gone.id);
      await pump(t, repo);
      expect(find.text('مزارع النخيل'), findsOneWidget);
      expect(find.text('مزرعة الوادي الأخضر'), findsOneWidget);
      expect(
        t.getTopLeft(find.text('مزارع النخيل')).dy,
        lessThan(t.getTopLeft(find.text('مزرعة الوادي الأخضر')).dy),
      );
      expect(find.text('ملغي'), findsNothing);

      await t.tap(find.text('السابقة'));
      await t.pumpAndSettle();
      expect(find.text('ملغي'), findsOneWidget);
      expect(find.text('مزرعة الوادي الأخضر'), findsNothing);

      await t.tap(find.text('القادمة'));
      await t.pumpAndSettle();
      await t.tap(find.text('مزارع النخيل'));
      await t.pumpAndSettle();
      expect(find.text('route:${Routes.visit(soon.id)}'), findsOneWidget);
    });
  });

  test('directions: Apple Maps with daddr on iOS, the API link elsewhere', () {
    const farm = VisitFarm(
      point: GeoPoint(24.7136, 46.6753),
      directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753',
    );
    final ios = visitDirectionsUri(farm, TargetPlatform.iOS);
    expect(ios.host, 'maps.apple.com');
    expect(ios.queryParameters['daddr'], '24.7136,46.6753');
    expect(visitDirectionsUri(farm, TargetPlatform.android).toString(), farm.directionsUrl);
  });
}

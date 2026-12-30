import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/data/address_repository.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/animals/animals_entry.dart';
import 'package:jazlah/features/animals/data/animals_repository.dart';
import 'package:jazlah/features/animals/domain/animal.dart';
import 'package:jazlah/features/animals/presentation/animal_detail_screen.dart';
import 'package:jazlah/features/animals/presentation/animal_schedule_screen.dart';
import 'package:jazlah/features/animals/presentation/animals_gate.dart';
import 'package:jazlah/features/animals/presentation/animals_list_screen.dart';
import 'package:jazlah/features/animals/presentation/animals_providers.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart' show CatalogPage, LocalizedText;
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart';
import 'package:jazlah/features/checkout/presentation/review_screen.dart' show OrderPlacedArgs;
import 'package:jazlah/features/notifications/presentation/push_routing.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart' hide Json;
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';
import 'package:jazlah/features/payment/data/payment_gateway.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/product/domain/product.dart' show Fulfilment;
import 'package:jazlah/l10n/app_localizations_ar.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

const home = Address(
  id: 'h1',
  label: 'المنزل',
  point: GeoPoint(24.8168, 46.6195),
  isDefault: true,
  city: 'الرياض',
  district: 'حي الملقا',
);

/// The Figma day: Tuesday 17 November 2026, so the strip starts on Wednesday 18.
DateTime figmaNow() => DateTime.utc(2026, 11, 17, 9);

/// The mock, recording what the screens sent; [refuse] fails the next scheduling or linking once.
class FakeAnimals extends MockAnimalsRepository {
  FakeAnimals({super.redirect, this.hangs = false}) : super(now: figmaNow, delay: Duration.zero);

  final bool hangs;
  ApiError? refuse;
  final payKeys = <String>[];
  final scheduled = <(AnimalSchedule, String, int, String)>[];
  final asked = <(Fulfilment, String?)>[];
  String? linked;

  Json of(String id) => animals.firstWhere((a) => a['id'] == id);

  @override
  Future<CatalogPage<Animal>> list({String? cursor}) =>
      hangs ? Completer<CatalogPage<Animal>>().future : super.list(cursor: cursor);

  @override
  Future<Animal> get(String id) => hangs ? Completer<Animal>().future : super.get(id);

  @override
  Future<List<CheckoutDay>> days(String id, {required Fulfilment method, String? addressId}) {
    asked.add((method, addressId));
    return super.days(id, method: method, addressId: addressId);
  }

  @override
  Future<AnimalPayResult> payDeposit(
    String id, {
    required String method,
    required String idempotencyKey,
    required String locale,
  }) {
    payKeys.add(idempotencyKey);
    return super.payDeposit(id, method: method, idempotencyKey: idempotencyKey, locale: locale);
  }

  @override
  Future<PlacedOrder> schedule(
    String id,
    AnimalSchedule choice, {
    required String paymentMethod,
    required int walletAmount,
    required String idempotencyKey,
    required String locale,
  }) async {
    scheduled.add((choice, paymentMethod, walletAmount, idempotencyKey));
    if (refuse case final e?) {
      refuse = null;
      throw e;
    }
    return super.schedule(
      id,
      choice,
      paymentMethod: paymentMethod,
      walletAmount: walletAmount,
      idempotencyKey: idempotencyKey,
      locale: locale,
    );
  }

  @override
  Future<Animal> linkOccasion(String id, String occasionRequestId) {
    linked = occasionRequestId;
    if (refuse case final e?) {
      refuse = null;
      throw e;
    }
    return super.linkOccasion(id, occasionRequestId);
  }
}

class Gateway implements PaymentGateway {
  Gateway(this.onOpen);

  final GatewayResult Function() onOpen;
  int opened = 0;

  @override
  Future<GatewayResult> startPayment(BuildContext context, PaymentAction action) async {
    opened++;
    return onOpen();
  }
}

Future<ProviderContainer> pumpAnimals(
  WidgetTester t,
  Widget screen,
  MockAnimalsRepository repo, {
  Set<Feature> flags = const {Feature.visits, Feature.occasions},
  List<Address> addresses = const [home],
  OccasionsRepository? occasions,
  PaymentGateway? gateway,
  String locale = 'ar',
  double height = 3000,
  double width = 390,
  bool settle = true,
}) async {
  final c = await t.pumpScreen(
    screen,
    prefs: {'locale': locale, 'onboardingSeen': true},
    flags: flags,
    overrides: [
      animalsRepositoryProvider.overrideWithValue(repo),
      addressRepositoryProvider.overrideWithValue(MockAddressRepository(seed: [...addresses])),
      if (occasions != null) occasionsRepositoryProvider.overrideWithValue(occasions),
      if (gateway != null) paymentGatewayProvider.overrideWithValue(gateway),
    ],
    routes: [
      GoRoute(
        path: Routes.orderPlaced,
        builder: (_, s) => Text('placed:${(s.extra! as OrderPlacedArgs).order.total}'),
      ),
    ],
  );
  t.view.physicalSize = Size(width, height);
  await t.pump();
  if (settle) {
    await t.pump(const Duration(seconds: 1)); // the mock address book answers after a delay
    await t.pumpAndSettle();
  }
  return c;
}

/// The seeded request `oc-1042`, back to waiting for its price.
Future<OccasionsRepository> waitingOccasion() async {
  final repo = MockOccasionsRepository(now: figmaNow, delay: Duration.zero);
  await repo.requestChange('oc-1042', 'x');
  return repo;
}

Future<void> tapText(WidgetTester t, String text) async {
  await t.tap(find.text(text).last);
  await t.pumpAndSettle();
}

JButton button(WidgetTester t, String label) => t.widget<JButton>(find.widgetWithText(JButton, label));

void main() {
  const pay = 'ادفع العربون 1,900.00 ر.س';
  const detail = AnimalDetailScreen(id: 'a1');
  const reserved = AnimalDetailScreen(id: 'a2');
  const schedule = AnimalScheduleScreen(id: 'a1');

  /// Past the toasts, which would leave their timer pending.
  Future<void> toastsOut(WidgetTester t) async {
    await t.pump(const Duration(seconds: 10));
    await t.pumpAndSettle();
  }

  group('domain', () {
    test('the contract JSON: optional fields, an unknown status and unknown actions', () {
      final json = {...FakeAnimals().of('a1')}
        ..['status'] = 'boarding'
        ..['weightKg'] = null
        ..['ageMonths'] = null
        ..['photo'] = {'id': 'm1', 'url': 'https://cdn.test/own.jpg'}
        ..['paymentMethods'] = null
        ..['allowedActions'] = ['schedule', 'teleport'];
      final a = Animal.fromJson(json);
      expect(a.status, AnimalStatus.unknown);
      expect(a.weightKg, isNull);
      expect(a.ageMonths, isNull);
      expect(a.imageUrl, 'https://cdn.test/own.jpg');
      expect(a.actions, {AnimalAction.schedule});
    });

    test('equal choices are equal, and the body is the contract one', () {
      AnimalSchedule make(String notes) => AnimalSchedule(
        method: Fulfilment.delivery,
        date: '2026-11-20',
        addressId: 'h1',
        cutId: 'c1',
        packaging: 'bags',
        exclusionIds: const ['e1'],
        notes: notes,
      );
      expect(make('x'), make('x'));
      expect(make('x').hashCode, make('x').hashCode);
      expect(make('x'), isNot(make('y')));
      expect(make('  ').toJson(), {
        'fulfilment': {'method': 'delivery', 'addressId': 'h1', 'date': '2026-11-20'},
        'cuttingStyleId': 'c1',
        'packaging': 'bags',
        'exclusionItemIds': ['e1'],
        'notes': null,
      });
    });

    test('the contract example: 210,000 + 1,500 + 2,500 - 50,000 - 5,000 = 159,000, VAT 27,913', () async {
      final repo = FakeAnimals();
      repo.of('a1')
        ..['agreedPriceHalalas'] = 210000
        ..['depositHalalas'] = 50000
        ..['remainingBeforeFeesHalalas'] = 155000;
      final q = await repo.quote(
        'a1',
        const AnimalSchedule(method: Fulfilment.delivery, date: '2026-11-20', packaging: 'vacuum'),
      );
      expect((q.total, q.vat), (159000, 27913));
    });

    test('ages in Arabic plurals', () {
      final l = AppLocalizationsAr();
      expect([1, 2, 9, 14, 100].map(l.animalAge), ['شهر واحد', 'شهران', '9 أشهر', '14 شهرًا', '100 شهر']);
      expect([1, 2, 9, 11].map(l.animalAged), ['عمر شهر', 'عمر شهرين', 'عمر 9 أشهر', 'عمر 11 شهرًا']);
    });
  });

  group('list', () {
    testWidgets('the animals with their facts and status, and one opens its page', (t) async {
      await pumpAnimals(t, const AnimalsListScreen(), FakeAnimals());
      expect(find.text('خروف نعيمي · \u20660142\u2069'), findsOneWidget);
      expect(find.text('48 كجم · عمر 9 أشهر'), findsOneWidget);
      expect(find.text('1,350.00 ر.س'), findsOneWidget);
      expect(find.text('عربون مدفوع'), findsOneWidget);
      expect(find.text('عربون مستحق'), findsOneWidget);
      expect(find.text('مجدول: 20 نوفمبر'), findsOneWidget);
      await tapText(t, 'خروف نعيمي · \u20660142\u2069');
      expect(find.text('route:/account/animals/a1'), findsOneWidget);
    });

    testWidgets('without a weight or an age the line is left out', (t) async {
      final repo = FakeAnimals();
      repo.animals.removeRange(1, 3);
      repo.of('a1')
        ..['weightKg'] = null
        ..['ageMonths'] = null;
      await pumpAnimals(t, const AnimalsListScreen(), repo);
      expect(find.textContaining('كجم'), findsNothing);
      expect(find.textContaining('عمر'), findsNothing);
    });

    testWidgets('empty: book a visit', (t) async {
      await pumpAnimals(t, const AnimalsListScreen(), FakeAnimals()..animals.clear());
      expect(find.text('لا توجد مواشٍ بعد'), findsOneWidget);
      await tapText(t, 'احجز زيارة');
      expect(find.text('route:${Routes.visits}'), findsOneWidget);
    });

    testWidgets('error, then retry', (t) async {
      final repo = FakeAnimals()..failWith = const ApiError(code: 'INTERNAL');
      await pumpAnimals(t, const AnimalsListScreen(), repo);
      expect(find.text('تعذّر تحميل مواشيك'), findsOneWidget);
      repo.failWith = null;
      await tapText(t, 'إعادة المحاولة');
      expect(find.text('خروف نعيمي · \u20660142\u2069'), findsOneWidget);
    });
  });

  group('detail', () {
    testWidgets('deposit due: locked days, the deadline, no scheduling or linking', (t) async {
      await pumpAnimals(t, reserved, FakeAnimals());
      expect(find.text('1,900.00 ر.س · مستحق'), findsOneWidget);
      expect(find.text('ادفع العربون لفتح المواعيد'), findsOneWidget);
      expect(find.textContaining('الحيوان محجوز لك لين'), findsOneWidget);
      expect(t.widget<DayStrip>(find.byType(DayStrip)).locked, isTrue);
      expect(find.text('تأكيد موعد الذبح'), findsNothing);
      expect(find.text('اربطه بطلب مناسبة'), findsNothing);
      expect(button(t, pay).onPressed, isNotNull);
    });

    testWidgets('paying the deposit needs a method, then opens the days', (t) async {
      final repo = FakeAnimals();
      await pumpAnimals(t, reserved, repo);
      await tapText(t, pay);
      expect(t.widget<JButton>(find.widgetWithText(JButton, pay).last).onPressed, isNull);
      expect(find.textContaining('الرصيد غير كافٍ'), findsOneWidget); // 120.00 in the wallet
      await tapText(t, 'بطاقة مدى');
      await tapText(t, pay);
      expect(repo.payKeys, hasLength(1));
      expect(find.text('1,900.00 ر.س · مدفوع'), findsOneWidget);
      expect(find.text('اختر يوم الذبح'), findsOneWidget);
      expect(find.text('تأكيد موعد الذبح'), findsOneWidget);
    });

    testWidgets('the hosted page: paid there, the animal is read until it says so', (t) async {
      final repo = FakeAnimals(redirect: true);
      final gateway = Gateway(() => GatewayResult.finished);
      await pumpAnimals(t, reserved, repo, gateway: gateway);
      await tapText(t, pay);
      await t.tap(find.text('بطاقة مدى'));
      await t.pump();
      await t.tap(find.text(pay).last);
      for (var i = 0; i < 5; i++) {
        await t.pump(const Duration(milliseconds: 500));
      }
      expect(gateway.opened, 1);
      expect(button(t, pay).loading, isTrue);
      repo.settle('a2');
      await t.pump(AnimalDetailScreen.pollEvery);
      await t.pumpAndSettle();
      expect(find.text('اختر يوم الذبح'), findsOneWidget);
    });

    testWidgets('the hosted page closed without paying: confirming, and the next attempt has a new key', (t) async {
      final repo = FakeAnimals(redirect: true);
      await pumpAnimals(t, reserved, repo, gateway: Gateway(() => GatewayResult.cancelled));
      for (var i = 0; i < 2; i++) {
        await tapText(t, pay);
        await tapText(t, 'بطاقة مدى');
        await tapText(t, pay);
      }
      expect(find.text('جاري تأكيد الدفع'), findsOneWidget);
      expect(repo.payKeys.toSet(), hasLength(2));
    });

    testWidgets('no page to open: says so instead of stopping silently', (t) async {
      await pumpAnimals(t, reserved, _NoPage());
      await tapText(t, pay);
      await tapText(t, 'بطاقة مدى');
      await tapText(t, pay);
      expect(find.textContaining('ما قدرنا نفتح صفحة الدفع'), findsOneWidget);
      await toastsOut(t);
    });

    testWidgets('paid, but the read after it fails: the paid state is shown, not the old button', (t) async {
      final repo = _PaidThenOffline();
      await pumpAnimals(t, reserved, repo);
      await tapText(t, pay);
      await tapText(t, 'بطاقة مدى');
      await tapText(t, pay);
      expect(find.text('1,900.00 ر.س · مدفوع'), findsOneWidget);
      expect(find.text(pay), findsNothing);
    });

    testWidgets('back from the order, the animal is read again', (t) async {
      final repo = FakeAnimals();
      await pumpAnimals(t, const AnimalDetailScreen(id: 'a3'), repo);
      await tapText(t, 'تتبّع الطلب');
      repo.of('a3') // the order was cancelled there
        ..['status'] = 'deposit_paid'
        ..['order'] = null;
      t.element(find.textContaining('route:')).pop();
      await t.pump(const Duration(seconds: 1));
      await t.pumpAndSettle();
      await t.pump(const Duration(seconds: 1)); // the address book, asked for only now
      await t.pumpAndSettle();
      expect(find.text('تأكيد موعد الذبح'), findsOneWidget);
    });

    testWidgets('days that do not load say so', (t) async {
      await pumpAnimals(t, detail, _NoDays());
      expect(find.byType(DaysError), findsOneWidget);
    });

    testWidgets('a declined payment says so', (t) async {
      final repo = FakeAnimals(redirect: true);
      await pumpAnimals(
        t,
        reserved,
        repo,
        gateway: Gateway(() {
          repo.settle('a2', paid: false);
          return GatewayResult.finished;
        }),
      );
      await tapText(t, pay);
      await tapText(t, 'بطاقة مدى');
      await tapText(t, pay);
      expect(find.textContaining('لم يكتمل الدفع'), findsOneWidget);
      expect(find.text('ادفع العربون لفتح المواعيد'), findsOneWidget);
      await toastsOut(t);
    });

    testWidgets('deposit paid: the days of the default address, a full day explains itself, the pick travels', (
      t,
    ) async {
      final repo = FakeAnimals();
      await pumpAnimals(t, detail, repo);
      expect(repo.asked, [(Fulfilment.delivery, 'h1')]);
      expect(find.text('-50.00 ر.س'), findsOneWidget); // the visit fee credit
      DayStrip strip() => t.widget<DayStrip>(find.byType(DayStrip));
      expect(strip().selected, '2026-11-18');
      await tapText(t, '19'); // full
      expect(strip().selected, '2026-11-18');
      expect(find.byType(JToast), findsOneWidget);
      await toastsOut(t);
      await tapText(t, '21');
      expect(strip().selected, '2026-11-21');
      await tapText(t, 'تأكيد موعد الذبح');
      expect(find.text('route:/account/animals/a1/schedule'), findsOneWidget);
    });

    testWidgets('no covered address: the pickup days', (t) async {
      final repo = FakeAnimals();
      await pumpAnimals(t, detail, repo, addresses: const []);
      expect(repo.asked, [(Fulfilment.pickup, null)]);
    });

    testWidgets('scheduled: the day, the order, nothing to confirm', (t) async {
      await pumpAnimals(t, const AnimalDetailScreen(id: 'a3'), FakeAnimals());
      expect(find.text('الذبح الجمعة 20 نوفمبر'), findsOneWidget);
      expect(button(t, 'تم تأكيد الموعد').onPressed, isNull);
      expect(find.text('إلغاء حجز الحيوان'), findsNothing);
      await tapText(t, 'تتبّع الطلب');
      expect(find.text('route:/orders/o-a3'), findsOneWidget);
    });

    testWidgets('scheduled with an unpaid order: continue the payment', (t) async {
      final repo = FakeAnimals();
      repo.of('a3')['order'] = {
        ...repo.of('a3')['order'] as Json,
        'status': 'pending_payment',
        'expiresAt': '2026-11-17T09:15:00.000Z',
      };
      await pumpAnimals(t, const AnimalDetailScreen(id: 'a3'), repo);
      expect(find.text('كمّل الدفع عشان يتأكد الموعد'), findsOneWidget);
      expect(find.text('تتبّع الطلب'), findsNothing);
      await tapText(t, 'متابعة الدفع');
      expect(find.text('route:${Routes.payment('o-a3')}'), findsOneWidget);
    });

    testWidgets('cancelling a paid deposit warns that it is not refunded', (t) async {
      final repo = FakeAnimals();
      await pumpAnimals(t, detail, repo);
      await tapText(t, 'إلغاء حجز الحيوان');
      expect(find.textContaining('العربون ما يرجع'), findsOneWidget);
      await tapText(t, 'تراجع');
      expect(repo.of('a1')['status'], 'deposit_paid');
      await tapText(t, 'إلغاء حجز الحيوان');
      await tapText(t, 'إلغاء حجز الحيوان');
      expect(find.text('ألغيته أنت'), findsOneWidget);
      expect(find.byType(DayStrip), findsNothing);
      expect(find.text('تأكيد موعد الذبح'), findsNothing);
    });

    testWidgets('cancelled by the seller: the note and the refund', (t) async {
      final repo = FakeAnimals();
      repo.of('a1')
        ..['status'] = 'cancelled'
        ..['cancelReason'] = 'vendor_cancelled'
        ..['cancelNote'] = 'مرض الحيوان'
        ..['refundStatus'] = 'pending';
      await pumpAnimals(t, detail, repo);
      expect(find.text('ألغاه البائع'), findsOneWidget);
      expect(find.text('مرض الحيوان\nالعربون في طريقه يرجع لك.'), findsOneWidget);
    });

    testWidgets('linking lists only the requests that wait for a price', (t) async {
      final repo = FakeAnimals();
      await pumpAnimals(t, detail, repo, occasions: await waitingOccasion());
      await tapText(t, 'اربطه بطلب مناسبة');
      expect(find.byType(JRadio), findsOneWidget);
      await t.tap(find.byType(JRadio));
      await t.pumpAndSettle();
      await tapText(t, 'ربط الحيوان');
      expect(repo.linked, 'oc-1042');
      expect(find.text('مرتبط بطلب مناسبة'), findsOneWidget);
      expect(find.text('عرض طلب المناسبة'), findsOneWidget);
    });

    testWidgets('a request that already has an animal is not offered again', (t) async {
      final repo = FakeAnimals();
      repo.animals.firstWhere((a) => a['id'] != 'a1')
        ..['status'] = 'linked_occasion'
        ..['occasionRequestId'] = 'oc-1042';
      await pumpAnimals(t, detail, repo, occasions: await waitingOccasion());
      await tapText(t, 'اربطه بطلب مناسبة');
      expect(find.byType(JRadio), findsNothing);
      expect(find.text('اطلب مناسبة'), findsOneWidget);
    });

    testWidgets('a cooked request is not offered', (t) async {
      final occasions = await waitingOccasion();
      final day = (await occasions.availability(fulfilment: OccasionFulfilment.pickup)).earliestDate!;
      final cooked = await occasions.submit(
        OccasionRequestInput(
          typeId: MockOccasionsRepository.aqiqahId,
          hostName: 'أبو خالد',
          guestCount: 60,
          eventDate: day,
          window: (start: '12:00', end: '14:00'),
          fulfilment: OccasionFulfilment.delivery,
          addressId: 'a1',
          lines: const [
            OccasionLineInput(
              productId: MockOccasionsRepository.goatId,
              sizeId: '3d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f60',
              quantity: 1,
              cookDishId: 'dish-mandi',
            ),
          ],
          notes: 'x', // waits for a price
        ),
      );
      expect(cooked.status, OccasionStatus.needsQuote);
      final repo = FakeAnimals();
      await pumpAnimals(t, detail, repo, occasions: occasions);
      await tapText(t, 'اربطه بطلب مناسبة');
      await t.tap(find.byType(JRadio)); // one row: the raw request
      await t.pumpAndSettle();
      await tapText(t, 'ربط الحيوان');
      expect(repo.linked, 'oc-1042');
    });

    testWidgets('linking refused, the request is cooked: says why', (t) async {
      final repo = FakeAnimals()..refuse = const ApiError(code: 'ANIMAL_OCCASION_COOKED');
      await pumpAnimals(t, detail, repo, occasions: await waitingOccasion());
      await tapText(t, 'اربطه بطلب مناسبة');
      await t.tap(find.byType(JRadio));
      await t.pumpAndSettle();
      await tapText(t, 'ربط الحيوان');
      expect(find.text('ما ينفع تربط الحيوان بطلب طبخ.'), findsOneWidget);
      await toastsOut(t);
    });

    testWidgets('a quoted request cannot be linked: make a new one', (t) async {
      await pumpAnimals(
        t,
        detail,
        FakeAnimals(),
        occasions: MockOccasionsRepository(now: figmaNow, delay: Duration.zero),
      );
      await tapText(t, 'اربطه بطلب مناسبة');
      expect(find.byType(JRadio), findsNothing);
      await tapText(t, 'اطلب مناسبة');
      expect(find.text('route:${Routes.occasionNew}'), findsOneWidget);
    });

    testWidgets('occasions off: no linking', (t) async {
      await pumpAnimals(t, detail, FakeAnimals(), flags: {Feature.visits});
      expect(find.text('اربطه بطلب مناسبة'), findsNothing);
    });

    testWidgets('not found offers going back, not a retry', (t) async {
      await pumpAnimals(t, const AnimalDetailScreen(id: 'nope'), FakeAnimals());
      expect(find.text('تعذّر تحميل البيانات'), findsOneWidget);
      expect(find.text('رجوع'), findsOneWidget);
      expect(find.text('إعادة المحاولة'), findsNothing);
    });

    testWidgets('another error retries', (t) async {
      final repo = FakeAnimals()..failWith = const ApiError(code: ApiError.network);
      await pumpAnimals(t, detail, repo);
      repo.failWith = null;
      await tapText(t, 'إعادة المحاولة');
      await t.pump(const Duration(seconds: 1));
      expect(find.text('خروف نعيمي · \u20660142\u2069'), findsOneWidget);
    });
  });

  group('schedule', () {
    testWidgets('delivery, vacuum, mada: the quote, then the order placed', (t) async {
      final repo = FakeAnimals();
      await pumpAnimals(t, const AnimalScheduleScreen(id: 'a1', date: '2026-11-20'), repo);
      // 1,350.00 + 25.00 delivery - 270.00 - 50.00
      expect(find.text('1,055.00 ر.س'), findsOneWidget);
      expect(find.text('-270.00 ر.س'), findsOneWidget);
      expect(button(t, 'تأكيد الطلب').onPressed, isNull); // no method yet
      await tapText(t, 'تفريغ هواء');
      expect(find.text('1,070.00 ر.س'), findsOneWidget);
      await tapText(t, 'أرباع');
      await tapText(t, 'بدون كرش');
      await t.enterText(find.byType(EditableText), ' شرائح رفيعة ');
      await tapText(t, 'بطاقة مدى');
      await tapText(t, 'تأكيد الطلب');
      final (choice, method, wallet, _) = repo.scheduled.single;
      expect(
        choice,
        const AnimalSchedule(
          method: Fulfilment.delivery,
          date: '2026-11-20',
          addressId: 'h1',
          cutId: 'c2',
          packaging: 'vacuum',
          exclusionIds: ['e2'],
          notes: 'شرائح رفيعة',
        ),
      );
      expect((method, wallet), ('mada', 0));
      expect(find.text('placed:107000'), findsOneWidget);
    });

    testWidgets('pickup: the farm, no delivery fee, no address sent', (t) async {
      final repo = FakeAnimals();
      await pumpAnimals(t, schedule, repo);
      await tapText(t, 'استلام من المتجر');
      expect(find.byType(PickupCard), findsOneWidget);
      expect(find.text('1,030.00 ر.س'), findsOneWidget);
      await tapText(t, 'بطاقة مدى');
      await tapText(t, 'تأكيد الطلب');
      expect(repo.scheduled.single.$1.addressId, isNull);
    });

    testWidgets('a lost answer keeps the key; a changed body gets a new one', (t) async {
      final repo = FakeAnimals()..refuse = const ApiError(code: ApiError.network);
      await pumpAnimals(t, schedule, repo);
      await tapText(t, 'بطاقة مدى');
      await tapText(t, 'تأكيد الطلب');
      await toastsOut(t);
      repo.refuse = const ApiError(code: ApiError.network);
      await tapText(t, 'تأكيد الطلب');
      await toastsOut(t);
      expect(repo.scheduled.map((s) => s.$4).toSet(), hasLength(1));
      await tapText(t, 'أرباع');
      await tapText(t, 'تأكيد الطلب');
      expect(repo.scheduled.map((s) => s.$4).toSet(), hasLength(2));
    });

    testWidgets('a day that filled up: the days are asked again', (t) async {
      final repo = FakeAnimals()..refuse = const ApiError(code: 'DAY_FULL');
      await pumpAnimals(t, schedule, repo);
      final before = repo.asked.length;
      await tapText(t, 'بطاقة مدى');
      await tapText(t, 'تأكيد الطلب');
      expect(repo.asked.length, before + 1);
      await toastsOut(t);
    });

    testWidgets('NOT_FOUND (an address deleted elsewhere): stays, and the next try sends a new key', (t) async {
      final repo = FakeAnimals()..refuse = const ApiError(code: 'NOT_FOUND');
      await pumpAnimals(t, schedule, repo);
      await tapText(t, 'بطاقة مدى');
      await tapText(t, 'تأكيد الطلب');
      expect(find.byType(AnimalScheduleScreen), findsOneWidget);
      await toastsOut(t);
      await tapText(t, 'تأكيد الطلب');
      expect(repo.scheduled.map((s) => s.$4).toSet(), hasLength(2));
    });

    testWidgets('an unpaid order goes to the payment step', (t) async {
      final repo = _Unpaid();
      await pumpAnimals(t, schedule, repo);
      await tapText(t, 'بطاقة مدى');
      await tapText(t, 'تأكيد الطلب');
      expect(find.text('route:${Routes.payment('o-a1')}'), findsOneWidget);
    });

    testWidgets('a full day shows why and has no quote', (t) async {
      await pumpAnimals(t, schedule, FakeAnimals());
      await tapText(t, '19');
      expect(find.byType(DayReasonCard), findsOneWidget);
      expect(button(t, 'تأكيد الطلب').onPressed, isNull);
      expect(find.text('المجموع الفرعي'), findsNothing);
    });

    testWidgets('no covered address: add one, nothing to confirm', (t) async {
      await pumpAnimals(t, schedule, FakeAnimals(), addresses: const []);
      expect(find.byType(NoCoveredAddress), findsOneWidget);
      expect(find.byType(DayStrip), findsNothing);
      expect(button(t, 'تأكيد الطلب').onPressed, isNull);
    });

    testWidgets('an animal that moved on: the status message and back', (t) async {
      await pumpAnimals(t, const AnimalScheduleScreen(id: 'a3'), FakeAnimals());
      expect(find.textContaining('حالة الحيوان تغيّرت'), findsOneWidget);
      expect(find.text('رجوع'), findsOneWidget);
    });

    testWidgets('a product no longer sold: the reason from the server, not «check your connection»', (t) async {
      final repo = FakeAnimals()
        ..failWith = const ApiError(code: 'PRODUCT_UNAVAILABLE', message: 'هذا المنتج غير متاح حالياً');
      await pumpAnimals(t, schedule, repo);
      expect(find.text('هذا المنتج غير متاح حالياً'), findsOneWidget);
    });
  });

  group('small phone, large text', () {
    setUpAll(loadGoldenFonts); // the test font's square letters are wider than the app's
    for (final (name, screen) in <(String, Widget)>[
      ('list', const AnimalsListScreen()),
      ('deposit due', reserved),
      ('deposit paid', detail),
      ('schedule', schedule),
    ]) {
      for (final lang in ['ar', 'en']) {
        testWidgets('$name ($lang) does not overflow at 320 and 1.3', (t) async {
          t.platformDispatcher.textScaleFactorTestValue = 1.3;
          addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
          await pumpAnimals(t, screen, FakeAnimals(), locale: lang, width: 320);
          expect(t.takeException(), isNull);
        });
      }
    }
  });

  group('entry points', () {
    test('a push opens the animal', () {
      expect(notificationLocation('animal', 'a1'), '/account/animals/a1');
      expect(notificationLocation('animal', ' '), isNull);
    });

    testWidgets('openAnimal', (t) async {
      await t.pumpScreen(
        Builder(
          builder: (c) => TextButton(onPressed: () => openAnimal(c, 'a1'), child: const Text('go')),
        ),
      );
      await tapText(t, 'go');
      expect(find.text('route:/account/animals/a1'), findsOneWidget);
    });

    for (final on in [true, false]) {
      testWidgets('visits ${on ? 'on' : 'off'}: the gate', (t) async {
        await t.pumpScreen(
          Builder(
            builder: (c) => TextButton(onPressed: () => c.go('/gated'), child: const Text('go')),
          ),
          flags: on ? {Feature.visits} : {},
          routes: [
            GoRoute(
              path: '/gated',
              builder: (_, _) => const AnimalsGate(child: Text('animals')),
            ),
          ],
        );
        await tapText(t, 'go');
        expect(find.text('animals'), on ? findsOneWidget : findsNothing);
        if (!on) expect(find.text('route:${Routes.home}'), findsOneWidget);
      });
    }

    testWidgets('the list sits under the orders tab (Figma)', (t) async {
      await t.pumpScreen(const MainShell(location: Routes.animals, child: SizedBox()));
      await t.pump(const Duration(seconds: 1));
      final bar = t.widget<JBottomTabBar>(find.byType(JBottomTabBar));
      expect(bar.items[bar.activeIndex].label, 'الطلبات');
    });
  });
}

/// Schedules an order that still waits for its payment.
class _Unpaid extends FakeAnimals {
  @override
  Future<PlacedOrder> schedule(
    String id,
    AnimalSchedule choice, {
    required String paymentMethod,
    required int walletAmount,
    required String idempotencyKey,
    required String locale,
  }) async => PlacedOrder(
    order: Order(
      id: 'o-$id',
      number: 'JZ-1',
      status: OrderStatus.pendingPayment,
      vendorId: 'v1',
      vendorName: const LocalizedText('مزرعة', 'Farm'),
      fulfilment: choice.method,
      deliveryDate: choice.date,
      subtotal: 1,
      discount: 0,
      deliveryFee: 0,
      total: 1,
      vatAmount: 0,
      paymentMethod: paymentMethod,
      items: const [],
      createdAt: figmaNow(),
    ),
  );
}

class _NoPage extends FakeAnimals {
  @override
  Future<AnimalPayResult> payDeposit(
    String id, {
    required String method,
    required String idempotencyKey,
    required String locale,
  }) async => (animal: await get(id), next: null);
}

class _PaidThenOffline extends FakeAnimals {
  @override
  Future<AnimalPayResult> payDeposit(
    String id, {
    required String method,
    required String idempotencyKey,
    required String locale,
  }) async {
    final r = await super.payDeposit(id, method: method, idempotencyKey: idempotencyKey, locale: locale);
    failWith = const ApiError(code: ApiError.network);
    return r;
  }
}

class _NoDays extends FakeAnimals {
  @override
  Future<List<CheckoutDay>> days(String id, {required Fulfilment method, String? addressId}) async =>
      throw const ApiError(code: 'INTERNAL');
}

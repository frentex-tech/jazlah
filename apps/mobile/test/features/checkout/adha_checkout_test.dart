import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/data/address_repository.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_selection.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/checkout/data/checkout_repository.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/checkout/presentation/checkout_screen.dart';
import 'package:jazlah/features/checkout/presentation/review_screen.dart';
import 'package:jazlah/features/payment/data/payment_repository.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/features/product/presentation/product_providers.dart';

import '../../helpers/cart_fakes.dart';
import '../../helpers/fakes.dart';
import '../../helpers/pump_screen.dart';

const _home = Address(id: 'a1', label: 'المنزل', point: GeoPoint(24.8168, 46.6195), isDefault: true, city: 'الرياض');

/// A Naeemi sheep cut in quarters (Adha, ADH #133).
CartItemInput _naimi([int quantity = 1]) => CartItemInput(
  productId: 'p-falah-adha-naimi',
  sizeId: 'sz-adha-medium',
  cutId: MockProductRepository.adhaQuarters,
  quantity: quantity,
);

const _eidMorning = 'a1b2c3d4-0000-4000-8000-000000000001';
const _eidAfternoon = 'a1b2c3d4-0000-4000-8000-000000000002';

/// Records the saves and the days asked; [failNext] refuses the next save; [left] sets slots' remaining.
class _Checkout extends MockCheckoutRepository {
  _Checkout(super.cart, {required super.addresses, this.left = const {}}) : super(delay: Duration.zero);

  final saved = <FulfilmentChoice>[];
  final Map<String, int> left;
  int asked = 0;
  ApiError? failNext;

  @override
  Future<List<CheckoutDay>> days(Fulfilment method, {String? addressId}) async {
    asked++;
    AdhaSlot slot(AdhaSlot s) => switch (left[s.id]) {
      null => s,
      final n => AdhaSlot(id: s.id, start: s.start, end: s.end, capacity: s.capacity, remaining: n, isAvailable: n > 0),
    };
    return [
      for (final d in await super.days(method, addressId: addressId))
        CheckoutDay(
          date: d.date,
          available: d.available,
          reason: d.reason,
          window: d.window,
          label: d.label,
          hijriDay: d.hijriDay,
          slots: [for (final s in d.slots) slot(s)],
        ),
    ];
  }

  @override
  Future<Cart> save(FulfilmentChoice choice) async {
    saved.add(choice);
    if (failNext case final e?) {
      failNext = null;
      throw e;
    }
    return super.save(choice);
  }
}

late MockCartRepository _cart;
late _Checkout _checkout;

Future<void> _settle(WidgetTester t) async {
  for (var i = 0; i < 4; i++) {
    await t.pump(const Duration(milliseconds: 250));
  }
}

Future<void> _pump(
  WidgetTester t, {
  Widget screen = const CheckoutScreen(),
  CartItemInput? item,
  FulfilmentChoice? fulfilment,
  AdhaSelection? selection,
  Map<String, int> slots = const {},
}) async {
  _cart = MockCartRepository(delay: Duration.zero);
  await _cart.add(item ?? _naimi());
  _cart.fulfilment = fulfilment;
  final book = MockAddressRepository(seed: [_home]);
  _checkout = _Checkout(_cart, addresses: book, left: slots);
  final orders = MockOrderRepository(_cart, _checkout, addresses: book, delay: Duration.zero);
  final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
  final c = await t.pumpScreen(
    screen,
    prefs: {'locale': 'ar', 'onboardingSeen': true},
    routes: [GoRoute(path: Routes.checkoutReview, builder: (_, _) => const Text('review'))],
    overrides: [
      tokenStorageProvider.overrideWithValue(tokens),
      authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
      productRepositoryProvider.overrideWithValue(MockProductRepository(delay: Duration.zero)),
      cartRepositoryProvider.overrideWithValue(_cart),
      cartSettingsProvider.overrideWithValue(MockCartRepository.opsSettings),
      addressRepositoryProvider.overrideWithValue(book),
      checkoutRepositoryProvider.overrideWithValue(_checkout),
      paymentRepositoryProvider.overrideWithValue(MockPaymentRepository(_cart, orders, delay: Duration.zero)),
      orderRepositoryProvider.overrideWithValue(orders),
    ],
  );
  c.read(adhaSelectionProvider.notifier).set(selection);
  await _settle(t);
}

VoidCallback? _continue(WidgetTester t) =>
    t.widget<JButton>(find.widgetWithText(JButton, 'متابعة إلى الدفع')).onPressed;

JChip _chip(WidgetTester t, String text) => t.widget<JChip>(find.widgetWithText(JChip, text));

void main() {
  group('checkout step 1, Adha cart', () {
    testWidgets('season days: label, hijri day; slots with remaining, the full one disabled', (t) async {
      await _pump(t);
      expect(find.text('يوم العيد'), findsOneWidget);
      expect(find.text('10 ذو الحجة'), findsOneWidget);
      expect(find.text('أول أيام التشريق'), findsOneWidget);
      expect(find.text('11 ذو الحجة'), findsOneWidget);
      // Eid day is chosen first: its morning slot is full, its afternoon has 40 left.
      expect(_chip(t, 'من 7:00 ص إلى 11:00 ص · مكتمل').onTap, isNull);
      expect(_chip(t, 'من 1:00 م إلى 5:00 م · 40 موعدًا متبقيًا').onTap, isNotNull);
    });

    testWidgets('no continue without a slot; the PATCH carries the slotId', (t) async {
      await _pump(t);
      expect(_continue(t), isNull);
      await t.tap(find.text('من 1:00 م إلى 5:00 م · 40 موعدًا متبقيًا'));
      await t.pump();
      expect(find.text('يصل من 1:00 م إلى 5:00 م'), findsOneWidget, reason: "the window is the slot's");
      expect(_continue(t), isNotNull);
      await t.tap(find.text('متابعة إلى الدفع'));
      await _settle(t);
      final choice = _checkout.saved.single;
      expect((choice.date, choice.slotId), ('2027-05-16', _eidAfternoon));
      expect(_cart.fulfilment?.slotId, _eidAfternoon);
      expect(_cart.fulfilment?.slot?.start, '13:00');
      expect(find.text('review'), findsOneWidget);
    });

    testWidgets("the day screen's choice prefills the day and the slot", (t) async {
      await _pump(
        t,
        selection: const AdhaSelection(
          vendorId: 'v-falah',
          date: '2027-05-19',
          slotId: 'a1b2c3d4-0000-4000-8000-000000000005',
          slotStart: '08:00',
          slotEnd: '14:00',
        ),
      );
      expect(_continue(t), isNotNull);
      await t.tap(find.text('متابعة إلى الدفع'));
      await _settle(t);
      expect(
        (_checkout.saved.single.date, _checkout.saved.single.slotId),
        ('2027-05-19', 'a1b2c3d4-0000-4000-8000-000000000005'),
      );
    });

    testWidgets("the cart's saved day and slot win over the day screen's choice", (t) async {
      await _pump(
        t,
        fulfilment: const FulfilmentChoice(
          method: Fulfilment.delivery,
          date: '2027-05-17',
          addressId: 'a1',
          slotId: 'a1b2c3d4-0000-4000-8000-000000000003',
        ),
        selection: const AdhaSelection(
          vendorId: 'v-falah',
          date: '2027-05-19',
          slotId: 'a1b2c3d4-0000-4000-8000-000000000005',
          slotStart: '08:00',
          slotEnd: '14:00',
        ),
      );
      await t.tap(find.text('متابعة إلى الدفع'));
      await _settle(t);
      expect(
        (_checkout.saved.single.date, _checkout.saved.single.slotId),
        ('2027-05-17', 'a1b2c3d4-0000-4000-8000-000000000003'),
      );
    });

    for (final (why, vendorId, productId) in [
      ('another store', 'v-nukhba', null),
      ('a product not in the cart', 'v-falah', 'p-falah-adha-goat'),
    ]) {
      testWidgets('a choice for $why does not prefill', (t) async {
        await _pump(
          t,
          selection: AdhaSelection(
            vendorId: vendorId,
            productId: productId,
            date: '2027-05-19',
            slotId: 'a1b2c3d4-0000-4000-8000-000000000005',
            slotStart: '08:00',
            slotEnd: '14:00',
          ),
        );
        expect(
          find.text('من 1:00 م إلى 5:00 م · 40 موعدًا متبقيًا'),
          findsOneWidget,
          reason: 'Eid day, the first open one',
        );
        expect(_continue(t), isNull);
      });
    }

    testWidgets('2 carcasses: a slot with 1 left cannot be picked, nor prefilled', (t) async {
      await _pump(
        t,
        item: _naimi(2),
        selection: const AdhaSelection(
          vendorId: 'v-falah',
          date: '2027-05-16',
          slotId: _eidAfternoon,
          slotStart: '13:00',
          slotEnd: '17:00',
        ),
        slots: const {_eidAfternoon: 1},
      );
      expect(_chip(t, 'من 1:00 م إلى 5:00 م · موعد واحد متبقٍ').onTap, isNull);
      expect(_continue(t), isNull);
    });

    testWidgets('DAY_FULL on the saved slot: it is not chosen again by itself', (t) async {
      await _pump(
        t,
        fulfilment: const FulfilmentChoice(
          method: Fulfilment.delivery,
          date: '2027-05-16',
          addressId: 'a1',
          slotId: _eidAfternoon,
        ),
      );
      expect(_chip(t, 'من 1:00 م إلى 5:00 م · 40 موعدًا متبقيًا').selected, isTrue);
      _checkout.failNext = const ApiError(code: FulfilmentError.dayFull, details: {'slotId': _eidAfternoon});
      await t.tap(find.text('متابعة إلى الدفع'));
      await _settle(t);
      expect(_chip(t, 'من 1:00 م إلى 5:00 م · 40 موعدًا متبقيًا').selected, isFalse);
      expect(_continue(t), isNull);
    });

    testWidgets('DAY_FULL on the slot: the slot text, the days read again, the slot chosen again', (t) async {
      await _pump(t);
      await t.tap(find.text('من 1:00 م إلى 5:00 م · 40 موعدًا متبقيًا'));
      await t.pump();
      final before = _checkout.asked;
      _checkout.failNext = const ApiError(
        code: FulfilmentError.dayFull,
        details: {'slotId': _eidAfternoon, 'remaining': 0},
      );
      await t.tap(find.text('متابعة إلى الدفع'));
      await t.pump();
      expect(find.text('اكتملت هذه الفترة، اختر فترة أخرى.'), findsOneWidget);
      await _settle(t);
      expect(_checkout.asked, greaterThan(before));
      expect(_continue(t), isNull);
    });
  });

  group('MockCheckoutRepository, Adha cart', () {
    Future<_Checkout> repo([int quantity = 1]) async {
      final cart = MockCartRepository(delay: Duration.zero);
      await cart.add(_naimi(quantity));
      return _Checkout(cart, addresses: MockAddressRepository(seed: [_home]));
    }

    test('the four season days; pickup leaves out the delivery-only day; the 18th is full', () async {
      final r = await repo();
      final delivery = await r.days(Fulfilment.delivery);
      expect(delivery.map((d) => d.date), ['2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19']);
      expect(delivery.map((d) => d.hijriDay), [10, 11, 12, 13]);
      expect(delivery[0].slots.firstWhere((s) => s.id == _eidMorning).isAvailable, isFalse);
      expect((delivery[2].available, delivery[2].reason), (false, DayReason.full));
      expect(
        (await r.days(Fulfilment.pickup)).map((d) => d.date),
        isNot(contains('2027-05-17')),
      );
    });

    test('slot required, on the date; more carcasses than remaining is DAY_FULL; not a season day', () async {
      Future<String?> code(_Checkout r, FulfilmentChoice c) async {
        try {
          await r.save(c);
          return null;
        } on ApiError catch (e) {
          return e.code;
        }
      }

      FulfilmentChoice on(String date, [String? slotId]) =>
          FulfilmentChoice(method: Fulfilment.delivery, date: date, addressId: 'a1', slotId: slotId);

      final r = await repo();
      expect(await code(r, on('2027-05-16')), AdhaError.slotRequired);
      expect(await code(r, on('2027-05-16', 'a1b2c3d4-0000-4000-8000-000000000003')), AdhaError.slotRequired);
      expect(await code(r, on('2027-05-20', _eidAfternoon)), FulfilmentError.dayNotAvailable);
      expect(await code(r, on('2027-05-16', _eidAfternoon)), isNull);

      final many = await repo(13); // the 17th's slot has 12 left
      try {
        await many.save(on('2027-05-17', 'a1b2c3d4-0000-4000-8000-000000000003'));
        fail('DAY_FULL expected');
      } on ApiError catch (e) {
        expect(e.code, FulfilmentError.dayFull);
        expect(e.details, {'slotId': 'a1b2c3d4-0000-4000-8000-000000000003', 'remaining': 12});
      }
    });

    test('an ordinary cart has no slots and refuses a slotId', () async {
      final cart = MockCartRepository(delay: Duration.zero);
      await cart.add(kebab);
      final r = _Checkout(cart, addresses: MockAddressRepository(seed: [_home]));
      final days = await r.days(Fulfilment.delivery);
      expect(days.every((d) => d.slots.isEmpty && d.hijriDay == null), isTrue);
      final open = days.firstWhere((d) => d.available).date;
      await expectLater(
        r.save(FulfilmentChoice(method: Fulfilment.delivery, date: open, addressId: 'a1', slotId: _eidAfternoon)),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', AdhaError.slotRequired)),
      );
    });
  });

  group('review: no cash on delivery for Adha', () {
    testWidgets('an Adha cart without cod shows the note', (t) async {
      await _pump(
        t,
        screen: const ReviewScreen(),
        fulfilment: const FulfilmentChoice(
          method: Fulfilment.delivery,
          date: '2027-05-16',
          addressId: 'a1',
          slotId: _eidAfternoon,
          slot: TimeWindow('13:00', '17:00'),
        ),
      );
      await t.scrollUntilVisible(
        find.text('لا يتوفر الدفع عند الاستلام للأضاحي'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('لا يتوفر الدفع عند الاستلام للأضاحي'), findsOneWidget);
      expect(find.text('الدفع عند الاستلام'), findsNothing);
    });

    testWidgets('an ordinary cart never shows it', (t) async {
      await _pump(
        t,
        screen: const ReviewScreen(),
        item: kebab.withQuantity(3),
        fulfilment: const FulfilmentChoice(method: Fulfilment.delivery, date: '2026-11-11', addressId: 'a1'),
      );
      await t.scrollUntilVisible(find.text('الدفع عند الاستلام'), 200, scrollable: find.byType(Scrollable).first);
      expect(find.text('لا يتوفر الدفع عند الاستلام للأضاحي'), findsNothing);
    });

    test('placing an Adha cart with cod is PAYMENT_METHOD_NOT_AVAILABLE', () async {
      final cart = MockCartRepository(delay: Duration.zero);
      await cart.add(_naimi());
      final book = MockAddressRepository(seed: [_home]);
      final checkout = MockCheckoutRepository(cart, addresses: book, delay: Duration.zero);
      await checkout.save(
        const FulfilmentChoice(method: Fulfilment.delivery, date: '2027-05-16', addressId: 'a1', slotId: _eidAfternoon),
      );
      final orders = MockOrderRepository(cart, checkout, addresses: book, delay: Duration.zero);
      await expectLater(
        orders.place(idempotencyKey: 'k', paymentMethod: PaymentMethodCode.cod),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', PaymentError.methodNotAvailable)),
      );
      final placed = await orders.place(idempotencyKey: 'k2', paymentMethod: PaymentMethodCode.mada);
      expect(placed.order.window?.start, '13:00');
      final detail = await orders.detail(placed.order.id);
      expect(detail.adha?.slotId, _eidAfternoon);
      expect(detail.adha?.cancelUntil, DateTime.utc(2027, 5, 14, 10)); // 13:00 Riyadh on the 16th, less 48 h
    });
  });
}

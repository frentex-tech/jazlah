import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/data/address_repository.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/adha/presentation/adha_selection.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/checkout/data/checkout_repository.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/payment/data/payment_repository.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/features/product/presentation/product_providers.dart';

import '../../helpers/cart_fakes.dart';
import '../../helpers/fakes.dart';
import '../../helpers/pump_screen.dart';

const _home = Address(id: 'a1', label: 'المنزل', point: GeoPoint(24.8168, 46.6195), isDefault: true, city: 'الرياض');
const _naimi = CartItemInput(
  productId: 'p-falah-adha-naimi',
  sizeId: 'sz-adha-medium',
  cutId: MockProductRepository.adhaQuarters,
);
const _afternoon = 'a1b2c3d4-0000-4000-8000-000000000002';
const _selection = AdhaSelection(
  vendorId: 'v-falah',
  productId: 'p-falah-adha-naimi',
  date: '2027-05-16',
  slotId: _afternoon,
  slotStart: '13:00',
  slotEnd: '17:00',
);

class _Counting extends MockAdhaRepository {
  _Counting() : super(delay: const Duration(seconds: 1));

  int reads = 0;

  @override
  Future<AdhaSeason?> season() {
    reads++;
    return super.season();
  }
}

Future<String?> _code(Future<Object?> f) async {
  try {
    await f;
    return null;
  } on ApiError catch (e) {
    return e.code;
  }
}

/// Waits for [f] while pumping: the mocks' delays are fake timers in a widget test.
Future<T> _drive<T>(WidgetTester t, Future<T> f) async {
  var done = false;
  final result = f.whenComplete(() => done = true);
  for (var i = 0; i < 100 && !done; i++) {
    await t.pump(const Duration(milliseconds: 100));
  }
  return result;
}

void main() {
  /// The cart screen on the app's own mock repositories (USE_MOCKS wiring), signed in, with [season].
  Future<ProviderContainer> pumpCart(WidgetTester t, MockAdhaRepository season, {Set<Feature> flags = const {}}) async {
    final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
    final c = await t.pumpScreen(
      const CartScreen(),
      flags: flags,
      overrides: [
        cartMocksProvider.overrideWithValue(true),
        tokenStorageProvider.overrideWithValue(tokens),
        authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
        productRepositoryProvider.overrideWithValue(MockProductRepository(delay: Duration.zero)),
        addressRepositoryProvider.overrideWithValue(MockAddressRepository(seed: [_home])),
        adhaRepositoryProvider.overrideWithValue(season),
      ],
    );
    final cart = c.read(cartRepositoryProvider) as MockCartRepository;
    await _drive(t, cart.add(_naimi));
    cart.fulfilment = const FulfilmentChoice(
      method: Fulfilment.delivery,
      date: '2027-05-16',
      addressId: 'a1',
      slotId: _afternoon,
    );
    c.invalidate(cartProvider);
    await _drive(t, c.read(cartProvider.future));
    await t.pump();
    return c;
  }

  JButton checkout(WidgetTester t) => t.widget<JButton>(find.widgetWithText(JButton, 'متابعة إلى الدفع'));

  /// The Adha line is unavailable, checkout disabled, no season days, and placing is ITEM_UNAVAILABLE.
  Future<void> expectBlocked(WidgetTester t, ProviderContainer c) async {
    expect(find.text('غير متوفر'), findsOneWidget);
    expect(checkout(t).onPressed, isNull);
    expect(await _drive(t, c.read(checkoutRepositoryProvider).days(Fulfilment.delivery)), isEmpty);
    expect(
      await _drive(
        t,
        _code(c.read(orderRepositoryProvider).place(idempotencyKey: 'k', paymentMethod: PaymentMethodCode.mada)),
      ),
      OrderError.itemUnavailable,
    );
  }

  group('contract §1: deactivating the season or `adha` off blocks the Adha cart', () {
    testWidgets('the season deactivated', (t) async {
      final season = MockAdhaRepository(delay: Duration.zero);
      final c = await pumpCart(t, season, flags: const {Feature.adha});
      expect(find.text('غير متوفر'), findsNothing);
      expect(checkout(t).onPressed, isNotNull);
      expect(await _drive(t, c.read(checkoutRepositoryProvider).days(Fulfilment.delivery)), hasLength(4));

      season.active = false;
      c.invalidate(cartProvider);
      await _drive(t, c.read(cartProvider.future));
      await t.pump();
      await expectBlocked(t, c);
    });

    testWidgets('the season closed (past the last booking day)', (t) async {
      final c = await pumpCart(
        t,
        MockAdhaRepository(now: () => DateTime.utc(2027, 5, 17), delay: Duration.zero),
        flags: const {Feature.adha},
      );
      await expectBlocked(t, c);
    });

    testWidgets('`adha` off', (t) async {
      final c = await pumpCart(t, MockAdhaRepository(delay: Duration.zero));
      await expectBlocked(t, c);
    });
  });

  testWidgets('the season is read again every minute; the banner keeps it meanwhile', (t) async {
    final repo = _Counting(); // each read takes a second
    final c = ProviderContainer(
      overrides: [
        featureOnProvider(Feature.adha).overrideWithValue(true),
        adhaRepositoryProvider.overrideWithValue(repo),
      ],
    );
    final sub = c.listen(adhaVisibleProvider, (_, _) {});
    await t.pump(const Duration(seconds: 1));
    await t.pump();
    expect((repo.reads, c.read(adhaVisibleProvider)), (1, true));
    await t.pump(const Duration(seconds: 58));
    expect(repo.reads, 1);
    await t.pump(const Duration(seconds: 1)); // a minute after the first read started
    await t.pump();
    expect(repo.reads, 2);
    expect(c.read(adhaSeasonProvider).isLoading, isTrue);
    expect(c.read(adhaVisibleProvider), isTrue, reason: 'no blink while reloading');
    await t.pump(const Duration(seconds: 1));
    expect(c.read(adhaVisibleProvider), isTrue);

    repo.active = false; // deactivated: hidden after the next read
    await t.pump(const Duration(seconds: 60));
    await t.pump(const Duration(seconds: 1));
    expect((repo.reads, c.read(adhaVisibleProvider)), (3, false));
    sub.close();
    c.dispose();
    await t.pump();
  });

  group("the day screen's choice is dropped", () {
    late MockCartRepository server;

    Future<ProviderContainer> pump(WidgetTester t) async {
      server = MockCartRepository(delay: Duration.zero);
      await server.add(_naimi);
      final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
      final c = await t.pumpScreen(
        const SizedBox(),
        overrides: [
          tokenStorageProvider.overrideWithValue(tokens),
          authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
          productRepositoryProvider.overrideWithValue(MockProductRepository(delay: Duration.zero)),
          cartRepositoryProvider.overrideWithValue(server),
          cartSettingsProvider.overrideWithValue(MockCartRepository.opsSettings),
        ],
      );
      c.listen(adhaSelectionProvider, (_, _) {});
      await t.pump();
      expect((await c.read(cartProvider.future)).lines, hasLength(1));
      c.read(adhaSelectionProvider.notifier).set(_selection);
      return c;
    }

    testWidgets('kept while the Adha cart changes', (t) async {
      final c = await pump(t);
      final line = c.read(cartProvider).value!.lines.single.id;
      await c.read(cartProvider.notifier).setQuantity(line, 2);
      await t.pump();
      expect(c.read(adhaSelectionProvider), isNotNull);
    });

    testWidgets('after an order is placed (the cart re-read empty)', (t) async {
      final c = await pump(t);
      await server.clear(); // what placing does on the server
      c.invalidate(cartProvider);
      await c.read(cartProvider.future);
      await t.pump();
      expect(c.read(adhaSelectionProvider), isNull);
    });

    testWidgets('when the cart is emptied', (t) async {
      final c = await pump(t);
      await c.read(cartProvider.notifier).clear();
      await t.pump();
      expect(c.read(adhaSelectionProvider), isNull);
    });

    testWidgets('when the cart is replaced by other lines', (t) async {
      final c = await pump(t);
      await c.read(cartProvider.notifier).add(kebab, replace: true);
      await t.pump();
      expect(c.read(adhaSelectionProvider), isNull);
    });

    testWidgets('on sign-out (account data cleared)', (t) async {
      final c = await pump(t);
      c.read(accountDataClearedProvider.notifier).fire();
      expect(c.read(adhaSelectionProvider), isNull);
    });
  });

  group('mocks with the flags off (adha §1, kitchens §1)', () {
    test('an Adha detail is NOT_FOUND unless Adha sells; a cooked dish unless kitchens is on', () async {
      final adhaOff = MockProductRepository(delay: Duration.zero, sells: (type) async => type == 'cooked');
      expect(await _code(adhaOff.product('p-falah-adha-naimi')), 'NOT_FOUND');
      expect(await _code(adhaOff.product('p-jazlah-mandi')), isNull);
      expect(await _code(adhaOff.product('p-falah-ribeye')), isNull);
      final kitchensOff = MockProductRepository(delay: Duration.zero, sells: (type) async => type == 'adha');
      expect(await _code(kitchensOff.product('p-jazlah-mandi')), 'NOT_FOUND');
      expect(await _code(kitchensOff.product('p-falah-adha-naimi')), isNull);
    });

    test('the seeded Adha and cooked orders only with their flags', () async {
      final cart = MockCartRepository(delay: Duration.zero);
      final book = MockAddressRepository(seed: [_home]);
      List<String> ids({required bool adha, required bool cooked}) => MockOrderRepository(
        cart,
        MockCheckoutRepository(cart, addresses: book, delay: Duration.zero),
        addresses: book,
        seedPast: true,
        seedAdha: adha,
        seedCooked: cooked,
        delay: Duration.zero,
      ).orders.map((o) => o.id).toList();
      expect(ids(adha: true, cooked: true), containsAll(['o-adha', 'o-cooked']));
      expect(ids(adha: false, cooked: false), isNot(anyOf(contains('o-adha'), contains('o-cooked'))));
      expect(ids(adha: false, cooked: false), hasLength(2));
    });
  });

  test('no cash on delivery for an Adha cart, whatever codMax (adha.md §4.5)', () async {
    final cart = MockCartRepository(delay: Duration.zero);
    await cart.add(_naimi);
    final book = MockAddressRepository(seed: [_home]);
    final orders = MockOrderRepository(
      cart,
      MockCheckoutRepository(cart, addresses: book, delay: Duration.zero),
      addresses: book,
      delay: Duration.zero,
    );
    final payments = MockPaymentRepository(cart, orders, codMax: 1 << 40, delay: Duration.zero);
    final methods = (await payments.methods()).options.map((o) => o.method);
    expect(methods, isNot(contains(PaymentMethodCode.cod)));
    expect(methods, contains(PaymentMethodCode.mada));

    await cart.clear();
    await cart.add(kebab.withQuantity(3));
    expect((await payments.methods()).options.map((o) => o.method), contains(PaymentMethodCode.cod));
  });
}

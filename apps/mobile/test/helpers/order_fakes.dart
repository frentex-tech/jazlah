import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/data/address_repository.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/checkout/data/checkout_repository.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/features/product/presentation/product_providers.dart';
import 'package:jazlah/features/ratings/data/ratings_repository.dart';
import 'package:jazlah/features/ratings/presentation/ratings_providers.dart';
import 'package:jazlah/features/stories/data/stories_repository.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';

import 'cart_fakes.dart';
import 'fakes.dart';
import 'pump_screen.dart';

const _home = Address(id: 'a1', label: 'المنزل', point: GeoPoint(24.8168, 46.6195), isDefault: true, city: 'الرياض');
final _now = DateTime.utc(2026, 11, 10, 10);

/// One placed delivery order `o-1` on the mock order server, set to [status] and paid with [method] (a card order is
/// paid in full), and [screen] pushed over a root page with [flags] on.
Future<MockOrderRepository> pumpOrderScreen(
  WidgetTester t,
  Widget screen, {
  String status = OrderStatus.confirmed,
  String method = PaymentMethodCode.mada,
  Set<Feature> flags = const {},
  Map<String, dynamic> clientSettings = const {},
  List<dynamic> overrides = const [],
  String locale = 'ar',
}) async {
  final cart = MockCartRepository(delay: Duration.zero);
  await cart.add(kebab.withQuantity(3));
  cart.fulfilment = const FulfilmentChoice(method: Fulfilment.delivery, date: '2026-11-11', addressId: 'a1');
  final book = MockAddressRepository(seed: [_home]);
  final checkout = MockCheckoutRepository(cart, addresses: book, now: () => _now, delay: Duration.zero);
  final orders = MockOrderRepository(cart, checkout, addresses: book, now: () => _now, delay: Duration.zero);
  await t.runAsync(() => orders.place(idempotencyKey: 'k', paymentMethod: PaymentMethodCode.cod));
  orders.orders[0] = orders.orders[0].copyWith(status: status, paymentMethod: method);
  final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
  await t.pumpPushed(
    screen,
    overrides: [
      tokenStorageProvider.overrideWithValue(tokens),
      authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
      productRepositoryProvider.overrideWithValue(MockProductRepository(delay: Duration.zero)),
      cartRepositoryProvider.overrideWithValue(cart),
      addressRepositoryProvider.overrideWithValue(book),
      checkoutRepositoryProvider.overrideWithValue(checkout),
      orderRepositoryProvider.overrideWithValue(orders),
      ordersRepositoryProvider.overrideWithValue(orders),
      orderRealtimeProvider.overrideWithValue(null),
      ...overrides,
    ],
    flags: flags,
    clientSettings: clientSettings,
    locale: locale,
  );
  for (var i = 0; i < 4; i++) {
    await t.pump(const Duration(milliseconds: 250));
  }
  return orders;
}

/// A delivered order `o-1` on a 360dp phone with rating, complaints and stories on, so its footer has three buttons;
/// the rating sheet that opens by itself is closed.
Future<void> deliveredAt360(WidgetTester t, {String locale = 'ar'}) async {
  await pumpOrderScreen(
    t,
    const OrderDetailScreen(id: 'o-1'),
    status: OrderStatus.delivered,
    flags: const {Feature.ratings, Feature.complaints, Feature.vendorStories},
    overrides: [
      ratingsRepositoryProvider.overrideWithValue(MockRatingsRepository(delay: Duration.zero)),
      storiesRepositoryProvider.overrideWithValue(MockStoriesRepository()),
    ],
    locale: locale,
  );
  await t.pumpAndSettle();
  if (find.byType(JBottomSheet).evaluate().isNotEmpty) {
    Navigator.of(t.element(find.byType(JBottomSheet))).pop();
    await t.pumpAndSettle();
  }
  t.view.physicalSize = const Size(360, 780);
  await t.pumpAndSettle();
}

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/storage/token_storage.dart';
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
import 'package:jazlah/features/orders/presentation/cancel_order_screen.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/features/product/presentation/product_providers.dart';

import '../../helpers/cart_fakes.dart';
import '../../helpers/fakes.dart';
import '../../helpers/pump_screen.dart';

const _home = Address(id: 'a1', label: 'المنزل', point: GeoPoint(24.8168, 46.6195), isDefault: true, city: 'الرياض');
final _now = DateTime.utc(2026, 11, 10, 10);

late MockOrderRepository _orders;

/// One placed delivery order `o-1`, set to [status] and paid with [method] (a card order is paid in full).
Future<void> _pump(
  WidgetTester t,
  Widget screen, {
  String status = OrderStatus.confirmed,
  String method = PaymentMethodCode.mada,
  bool flag = true,
}) async {
  final cart = MockCartRepository(delay: Duration.zero);
  await cart.add(kebab.withQuantity(3));
  cart.fulfilment = const FulfilmentChoice(method: Fulfilment.delivery, date: '2026-11-11', addressId: 'a1');
  final book = MockAddressRepository(seed: [_home]);
  final checkout = MockCheckoutRepository(cart, addresses: book, now: () => _now, delay: Duration.zero);
  _orders = MockOrderRepository(cart, checkout, addresses: book, now: () => _now, delay: Duration.zero);
  await t.runAsync(() => _orders.place(idempotencyKey: 'k', paymentMethod: PaymentMethodCode.cod));
  _orders.orders[0] = _orders.orders[0].copyWith(status: status, paymentMethod: method);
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
      orderRepositoryProvider.overrideWithValue(_orders),
      ordersRepositoryProvider.overrideWithValue(_orders),
      orderRealtimeProvider.overrideWithValue(null),
    ],
    flags: {if (flag) Feature.cancellation},
  );
  for (var i = 0; i < 4; i++) {
    await t.pump(const Duration(milliseconds: 250));
  }
}

void main() {
  group('order detail', () {
    testWidgets('no cancel button while the flag is off (build 4)', (t) async {
      await _pump(t, const OrderDetailScreen(id: 'o-1'), flag: false);
      expect(find.text('إلغاء الطلب'), findsNothing);
      expect(find.text('تواصل مع الدعم'), findsNothing);
    });

    testWidgets('«إلغاء الطلب» before preparing opens the cancel flow', (t) async {
      await _pump(t, const OrderDetailScreen(id: 'o-1'));
      await t.tap(find.text('إلغاء الطلب'));
      await t.pumpAndSettle();
      expect(find.text('route:/orders/o-1/cancel'), findsOneWidget);
    });

    testWidgets('«تواصل مع الدعم» replaces it once preparing started', (t) async {
      await _pump(t, const OrderDetailScreen(id: 'o-1'), status: OrderStatus.preparing);
      expect(find.text('إلغاء الطلب'), findsNothing);
      expect(find.text('تواصل مع الدعم'), findsOneWidget);
    });
  });

  testWidgets('reason, refund to the wallet, done: the order is cancelled and the wallet credited', (t) async {
    await _pump(t, const CancelOrderScreen(id: 'o-1'));
    final total = _orders.orders[0].total;
    final before = _orders.wallet.balance;
    expect(find.text('لماذا تريد إلغاء الطلب؟'), findsOneWidget);
    await t.tap(find.text('متابعة'));
    await t.pump();
    expect(find.text('كيف تريد استرداد المبلغ؟'), findsNothing, reason: 'no reason chosen yet');
    await t.tap(find.text('غيّرت رأيي'));
    await t.pump();
    await t.tap(find.text('متابعة'));
    await t.pumpAndSettle();
    expect(find.text('كيف تريد استرداد المبلغ؟'), findsOneWidget);
    expect(find.text('إلى محفظة جزلة'), findsOneWidget);
    expect(find.text('إلى وسيلة الدفع الأصلية'), findsOneWidget);
    expect(find.text('رسوم الإلغاء'), findsOneWidget);
    await t.tap(find.text('تأكيد الإلغاء'));
    await t.pumpAndSettle();
    expect(find.text('تم إلغاء الطلب'), findsOneWidget);
    expect(_orders.orders[0].status, OrderStatus.cancelled);
    expect(_orders.wallet.balance, before + total);
    await t.tap(find.text('العودة إلى الطلبات'));
    await t.pumpAndSettle();
    expect(find.text('route:/orders'), findsOneWidget);
  });

  testWidgets('back from the refund step returns to the reason', (t) async {
    await _pump(t, const CancelOrderScreen(id: 'o-1'));
    await t.tap(find.text('سبب آخر'));
    await t.pump();
    expect(find.text('اكتب السبب (اختياري)'), findsOneWidget);
    await t.tap(find.text('متابعة'));
    await t.pumpAndSettle();
    await t.tap(find.text('رجوع'));
    await t.pumpAndSettle();
    expect(find.text('لماذا تريد إلغاء الطلب؟'), findsOneWidget);
  });

  testWidgets('cash on delivery: nothing to refund and no destination to choose', (t) async {
    await _pump(t, const CancelOrderScreen(id: 'o-1'), method: PaymentMethodCode.cod);
    await t.tap(find.text('غيّرت رأيي'));
    await t.pump();
    await t.tap(find.text('متابعة'));
    await t.pumpAndSettle();
    expect(find.text('لم تدفع شيئًا بعد، فلا يوجد مبلغ للاسترداد.'), findsOneWidget);
    expect(find.text('إلى محفظة جزلة'), findsNothing);
  });

  testWidgets('preparing started meanwhile: the not-allowed state', (t) async {
    await _pump(t, const CancelOrderScreen(id: 'o-1'));
    await t.tap(find.text('غيّرت رأيي'));
    await t.pump();
    await t.tap(find.text('متابعة'));
    await t.pumpAndSettle();
    _orders.orders[0] = _orders.orders[0].copyWith(status: OrderStatus.preparing);
    await t.tap(find.text('تأكيد الإلغاء'));
    await t.pumpAndSettle();
    expect(find.text('لا يمكن إلغاء الطلب الآن'), findsOneWidget);
    expect(_orders.orders[0].status, OrderStatus.preparing);
  });
}

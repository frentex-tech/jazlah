import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/features/addresses/data/address_repository.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/checkout/data/checkout_repository.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/orders/data/cancellation_repository.dart';
import 'package:jazlah/features/orders/presentation/cancel_order_screen.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';

import '../../helpers/fakes.dart';
import '../../helpers/pump_screen.dart';

const _home = Address(id: 'a1', label: 'المنزل', point: GeoPoint(24.8168, 46.6195), isDefault: true, city: 'الرياض');

/// The seeded Adha order `o-adha` (Eid day 13:00–17:00) may be cancelled until 2027-05-14 10:00 UTC.
final _cancelUntil = DateTime.utc(2027, 5, 14, 10);

/// Counts the detail reads.
class _Orders extends MockOrderRepository {
  _Orders(super.cart, super.checkout, {required super.addresses, super.now})
    : super(seedPast: true, delay: Duration.zero);

  int reads = 0;

  @override
  Future<OrderDetail> detail(String id) {
    reads++;
    return super.detail(id);
  }
}

late DateTime _clock;
late _Orders _orders;

Future<void> _pump(WidgetTester t, Widget screen) async {
  final cart = MockCartRepository(delay: Duration.zero);
  final book = MockAddressRepository(seed: [_home]);
  final checkout = MockCheckoutRepository(cart, addresses: book, delay: Duration.zero);
  _orders = _Orders(cart, checkout, addresses: book, now: () => _clock);
  final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
  await t.pumpPushed(
    screen,
    overrides: [
      tokenStorageProvider.overrideWithValue(tokens),
      authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
      cartRepositoryProvider.overrideWithValue(cart),
      addressRepositoryProvider.overrideWithValue(book),
      checkoutRepositoryProvider.overrideWithValue(checkout),
      orderRepositoryProvider.overrideWithValue(_orders),
      ordersRepositoryProvider.overrideWithValue(_orders),
      orderRealtimeProvider.overrideWithValue(null),
    ],
    flags: const {Feature.cancellation},
  );
  for (var i = 0; i < 4; i++) {
    await t.pump(const Duration(milliseconds: 250));
  }
}

Future<void> _toRefund(WidgetTester t) async {
  await t.tap(find.text('غيّرت رأيي'));
  await t.pump();
  await t.tap(find.text('متابعة'));
  await t.pumpAndSettle();
}

void main() {
  test('the seeded Adha order: its slot, and cancelUntil 48 h before the slot', () async {
    final cart = MockCartRepository(delay: Duration.zero);
    final book = MockAddressRepository(seed: [_home]);
    final orders = MockOrderRepository(
      cart,
      MockCheckoutRepository(cart, addresses: book),
      addresses: book,
      seedPast: true,
      now: () => _cancelUntil.add(const Duration(minutes: 1)),
      delay: Duration.zero,
    );
    final d = await orders.detail('o-adha');
    expect((d.adha?.slotStart, d.adha?.slotEnd, d.adha?.cancelUntil), ('13:00', '17:00', _cancelUntil));
    expect(d.canCancel, isFalse, reason: 'past the window');
    await expectLater(
      orders.cancel('o-adha', reason: CancelReason.changedMind, to: RefundDestination.wallet),
      throwsA(isA<ApiError>().having((e) => e.code, 'code', AdhaError.cancelWindowClosed)),
    );
    expect((await orders.detail('o-1')).adha, isNull, reason: 'other orders have none');
  });

  testWidgets('order detail: «يمكنك الإلغاء حتى …» while it can be cancelled', (t) async {
    _clock = DateTime.utc(2027, 5, 10);
    await _pump(t, const OrderDetailScreen(id: 'o-adha'));
    expect(find.textContaining('يمكنك الإلغاء حتى'), findsOneWidget);
    expect(find.text('إلغاء الطلب'), findsOneWidget);
  });

  testWidgets('order detail: no deadline line once the window has closed', (t) async {
    _clock = _cancelUntil.add(const Duration(hours: 1));
    await _pump(t, const OrderDetailScreen(id: 'o-adha'));
    expect(find.textContaining('يمكنك الإلغاء حتى'), findsNothing);
    expect(find.text('إلغاء الطلب'), findsNothing);
  });

  testWidgets('the window closes during the flow: the contract text, and the order is read again', (t) async {
    _clock = _cancelUntil.subtract(const Duration(minutes: 5));
    await _pump(t, const CancelOrderScreen(id: 'o-adha'));
    await _toRefund(t);
    expect(find.text('تأكيد الإلغاء'), findsOneWidget);
    _clock = _cancelUntil.add(const Duration(minutes: 1));
    final reads = _orders.reads;
    await t.tap(find.text('تأكيد الإلغاء'));
    await t.pumpAndSettle();
    expect(find.text('انتهت مدة إلغاء الأضحية، تواصل مع خدمة العملاء'), findsOneWidget);
    expect(_orders.reads, greaterThan(reads));
    expect(_orders.orders.firstWhere((o) => o.id == 'o-adha').status, OrderStatus.confirmed);
  });

  testWidgets('already past the window when the refund is asked: the contract text', (t) async {
    _clock = _cancelUntil.add(const Duration(minutes: 1));
    await _pump(t, const CancelOrderScreen(id: 'o-adha'));
    final reads = _orders.reads;
    await _toRefund(t);
    expect(find.text('انتهت مدة إلغاء الأضحية، تواصل مع خدمة العملاء'), findsOneWidget);
    expect(_orders.reads, greaterThan(reads));
  });
}

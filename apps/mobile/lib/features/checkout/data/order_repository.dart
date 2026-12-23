import 'dart:async';
import 'dart:math';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/addresses/data/address_repository.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/checkout/data/checkout_repository.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/orders/data/cancellation_repository.dart';
import 'package:jazlah/features/orders/data/orders_repository.dart';
import 'package:jazlah/features/payment/data/payment_repository.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/product/domain/product.dart';

/// Placing an order (ORD-API-1). ORD-MOB-2 #85 adds the order list and detail.
// ignore: one_member_abstracts, the seam between the API and the USE_MOCKS data.
abstract interface class OrderRepository {
  /// `POST /v1/customer/orders` with the header `Idempotency-Key: [idempotencyKey]`: the caller's cart (with its
  /// fulfilment) becomes an order and the server clears the cart. The same key answers the same order.
  /// [walletAmount] halalas are paid from the wallet (the tender plan); [paymentMethod] pays the rest.
  /// [pointsToRedeem] loyalty points come off the items after the coupon (LOY-API-1).
  /// Throws ORDERING_PAUSED, DAY_FULL, ADDRESS_NOT_COVERED, FULFILMENT_NOT_SUPPORTED, PRICE_CHANGED, a COUPON_*
  /// code, POINTS_REDEMPTION_OUT_OF_RANGE, POINTS_INSUFFICIENT or one of [OrderError].
  Future<PlacedOrder> place({
    required String idempotencyKey,
    required String paymentMethod,
    int walletAmount = 0,
    int pointsToRedeem = 0,
  });
}

/// A random UUID v4: one per checkout attempt.
String newIdempotencyKey([Random? random]) {
  final r = random ?? Random.secure();
  final b = [for (var i = 0; i < 16; i++) r.nextInt(256)];
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  final h = [for (final x in b) x.toRadixString(16).padLeft(2, '0')].join();
  return '${h.substring(0, 8)}-${h.substring(8, 12)}-${h.substring(12, 16)}-${h.substring(16, 20)}-${h.substring(20)}';
}

/// ORD-API-1's placement in memory, for USE_MOCKS and tests, on the mock cart and scheduler: it re-checks the
/// pause, the prices, the minimum order, coverage and the day, snapshots the lines, numbers the order in Riyadh
/// time ([now] is injectable) and clears the cart. One order per idempotency key, also for parallel calls.
/// It is also the mock payment server (PAY-API-1, ORD-API-2): it debits the [wallet], keeps each order's
/// payments, captures or fails them on the fake provider's decision, and cancels an unpaid order after
/// [paymentTimeout] (giving the wallet part back).
// USE_MOCKS only (demos and tests); real builds use ApiOrderRepository and ApiPaymentRepository.
class MockOrderRepository implements OrderRepository, OrdersRepository, OrderRealtime, CancellationRepository {
  MockOrderRepository(
    this.cart,
    this.checkout, {
    required this.addresses,
    MockWallet? wallet,
    DateTime Function()? now,
    this.codAutoConfirm = false,
    bool seedPast = false,
    bool seedAdha = true,
    bool seedCooked = true,
    this.delay = const Duration(milliseconds: 600),
  }) : wallet = wallet ?? MockWallet(),
       now = now ?? DateTime.now {
    // [seedAdha] / [seedCooked]: the open Adha and cooked orders, only while `adha` / `kitchens` are on.
    if (seedPast) _seed(adha: seedAdha, cooked: seedCooked);
  }

  final MockCartRepository cart;
  final MockCheckoutRepository checkout;
  final AddressRepository addresses;
  final MockWallet wallet;
  final DateTime Function() now;
  final Duration delay;

  /// `ops.cod.confirmation`: auto confirms a COD order, review leaves it `new` for the admin.
  bool codAutoConfirm;

  /// ORD-API-2: an unpaid order is cancelled after 15 minutes.
  static const paymentTimeout = Duration(minutes: 15);

  /// The orders created, in order.
  final List<Order> orders = [];

  /// For tests and QA: the next placement finds the first line's price changed (PRICE_CHANGED, and the cart
  /// then shows its price banner).
  bool changePriceNext = false;

  final _byKey = <String, Future<PlacedOrder>>{};

  @override
  Future<PlacedOrder> place({
    required String idempotencyKey,
    required String paymentMethod,
    int walletAmount = 0,
    int pointsToRedeem = 0,
  }) async {
    final placing = _byKey[idempotencyKey] ??= _place(paymentMethod, walletAmount, pointsToRedeem);
    try {
      return await placing;
    } on Object {
      // A refusal saves nothing, so the same key may try again.
      if (identical(_byKey[idempotencyKey], placing)) _byKey.remove(idempotencyKey)?.ignore();
      rethrow;
    }
  }

  Future<PlacedOrder> _place(String paymentMethod, int walletAmount, int pointsToRedeem) async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    if (checkout.paused) throw const ApiError(code: FulfilmentError.orderingPaused);
    if (changePriceNext) {
      changePriceNext = false;
      final entries = await cart.read();
      if (entries.isNotEmpty) {
        final first = entries.first;
        await cart.write([first.copyWith(unitPriceSnapshot: first.unitPriceSnapshot - 500), ...entries.skip(1)]);
      }
    }
    final c = await cart.get(); // re-priced
    if (c.lines.isEmpty) throw const ApiError(code: OrderError.cartEmpty);
    if (c.issues.any((i) => i.code == CartIssueCode.priceChanged)) throw const ApiError(code: OrderError.priceChanged);
    if (c.issues.isNotEmpty) throw const ApiError(code: OrderError.itemUnavailable);
    if ((c.minOrderRemaining ?? 0) > 0) throw const ApiError(code: OrderError.minOrderNotMet);
    final f = c.fulfilment;
    if (f == null) throw const ApiError(code: OrderError.fulfilmentRequired);
    final address = f.method == Fulfilment.delivery
        ? (await addresses.list()).where((a) => a.id == f.addressId).firstOrNull
        : null;
    if (f.method == Fulfilment.delivery) {
      if (address == null) throw const ApiError(code: 'NOT_FOUND');
      if (!address.covered) throw const ApiError(code: FulfilmentError.addressNotCovered);
    }
    final day = (await checkout.days(f.method)).where((d) => d.date == f.date).firstOrNull;
    if (day == null || !day.available) {
      throw dayRefusal(day, adha: MockCheckoutRepository.isAdha(c));
    }
    final slot = checkout.slotFor(f, day, c);
    if (slot != null && paymentMethod == PaymentMethodCode.cod) {
      throw const ApiError(code: PaymentError.methodNotAvailable, details: {'method': 'cod'}); // adha.md §4.5
    }

    // The mock's points are worth a halala each, at most half the items after the coupon (the API's defaults).
    if (pointsToRedeem < 0 || pointsToRedeem > (c.subtotal - c.discount) ~/ 2) {
      throw const ApiError(code: OrderError.pointsOutOfRange);
    }
    final total = c.total - pointsToRedeem;
    final walletOnly = paymentMethod == PaymentMethodCode.wallet;
    final fromWallet = walletOnly ? total : walletAmount;
    if (fromWallet < 0 || (!walletOnly && fromWallet >= total)) throw const ApiError(code: 'VALIDATION_FAILED');
    if (fromWallet > wallet.balance) {
      throw const ApiError(code: OrderError.walletInsufficient);
    }

    final created = now().toUtc();
    final riyadh = created.add(const Duration(hours: 3));
    String two(int n) => n.toString().padLeft(2, '0');
    // Numbered across all days, not per Riyadh day like the server.
    final n = ++_count;
    final number = 'JZ-${two(riyadh.year % 100)}${two(riyadh.month)}${two(riyadh.day)}-${n.toString().padLeft(4, '0')}';
    final order = Order(
      id: 'o-$n',
      number: number,
      status: OrderStatus.pendingPayment,
      vendorId: c.vendorId!,
      vendorName: c.vendorName!,
      fulfilment: f.method,
      addressSnapshot: address,
      pickupSnapshot: f.method == Fulfilment.pickup ? c.pickup : null,
      deliveryDate: f.date,
      window: slot?.window ?? day.window,
      subtotal: c.subtotal,
      discount: c.discount,
      pointsDiscount: pointsToRedeem,
      deliveryFee: c.deliveryFee,
      total: total,
      vatAmount: c.vatIncluded,
      paymentMethod: paymentMethod,
      couponCode: c.couponCode,
      createdAt: created,
      walletAmount: fromWallet,
      items: [
        for (final l in c.lines)
          OrderItem(
            productId: l.item.productId,
            sizeId: l.item.sizeId,
            name: l.name!,
            sizeGrams: l.sizeGrams,
            cutId: l.item.cutId,
            cutName: l.cutName,
            packagingId: l.item.packagingId,
            exclusionIds: l.item.exclusionIds,
            notes: l.item.notes,
            quantity: l.item.quantity,
            unitPrice: l.unitPrice,
            lineTotal: l.lineTotal,
            image: l.image,
          ),
      ],
    );
    orders.add(order);
    if (slot != null) _adha[order.id] = adhaInfo(f.date, slot.id, slot.window);
    _history[order.id] = [OrderStatusChange(order.status, created)];
    wallet.balance -= fromWallet; // debited in the order transaction
    // The server clears the cart in the order transaction.
    await cart.write(const []);
    cart.onCleared();
    return _tender(order, paymentMethod, 'k-${order.id}');
  }

  final _payments = <String, List<_Payment>>{};
  final _paymentByKey = <String, PlacedOrder>{};
  final _restored = <String, int>{};

  Order _order(String id) {
    final o = orders.where((o) => o.id == id).firstOrNull;
    if (o == null) throw const ApiError(code: 'NOT_FOUND');
    return o;
  }

  /// Stores [o]; a status change goes to its history and to the realtime room, as ORD-API-2/3 do.
  void _save(Order o) {
    final i = orders.indexWhere((x) => x.id == o.id);
    final before = orders[i].status;
    orders[i] = o;
    if (o.status != before) {
      (_history[o.id] ??= []).add(OrderStatusChange(o.status, now().toUtc()));
      _events.add(o.id);
    }
  }

  var _count = 0;
  final _history = <String, List<OrderStatusChange>>{};
  final _events = StreamController<String?>.broadcast();

  /// A status change made elsewhere (the dashboard), for QA and tests.
  void transition(String orderId, String to) => _save(_order(orderId).copyWith(status: to));

  /// A missed-everything hint (a socket reconnecting), for QA and tests.
  void resync() => _events.add(null);

  @override
  bool get live => true;

  @override
  Stream<String?> orderUpdated() => _events.stream;

  void dispose() => unawaited(_events.close());

  @override
  Future<List<Order>> list({OrderScope? scope}) async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    [...orders].forEach(_expire);
    bool past(Order o) => pastOrderStatuses.contains(o.status);
    return [
      for (final o in orders)
        if (scope == null || (scope == OrderScope.past) == past(o)) o,
    ]..sort((a, b) => b.createdAt.compareTo(a.createdAt));
  }

  @override
  Future<OrderDetail> detail(String id) async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    final s = await status(id);
    final o = s.order;
    return OrderDetail(
      order: o,
      history: List.unmodifiable(_history[id] ?? const <OrderStatusChange>[]),
      paymentStatus: s.paymentStatus,
      canCancel: _cancellable(o) && !_windowClosed(o),
      canComplain: o.status == OrderStatus.delivered || o.status == OrderStatus.collected,
      cancelReason: _cancelReasons[id],
      cookingJob: _cookingJobs[id],
      adha: _adha[id],
    );
  }

  /// CAN-API-1 in memory: free before preparing; what was paid comes back (the wallet part always to the wallet).
  bool _cancellable(Order o) => o.status == OrderStatus.created || o.status == OrderStatus.confirmed;

  /// The season's `cancelUntilHoursBefore` (the mock season's 48, adha.md §4.6).
  static const adhaCancelHours = 48;

  /// An Adha order's `adha` (§4.6): `cancelUntil` is the slot's start on [date] (Riyadh) less [adhaCancelHours].
  static AdhaOrderInfo adhaInfo(String date, String slotId, TimeWindow slot) => AdhaOrderInfo(
    slotId: slotId,
    slotStart: slot.start,
    slotEnd: slot.end,
    cancelUntil: DateTime.parse('${date}T${slot.start}:00+03:00').subtract(const Duration(hours: adhaCancelHours)),
  );

  final _adha = <String, AdhaOrderInfo>{};

  bool _windowClosed(Order o) => _adha[o.id] != null && now().isAfter(_adha[o.id]!.cancelUntil);

  /// The customer cancel refusals: CANCEL_NOT_ALLOWED by status, else ADHA_CANCEL_WINDOW_CLOSED past the deadline.
  void _assertCancellable(Order o) {
    if (!_cancellable(o)) throw const ApiError(code: 'CANCEL_NOT_ALLOWED');
    if (_windowClosed(o)) {
      throw ApiError(
        code: AdhaError.cancelWindowClosed,
        details: {'cancelUntil': _adha[o.id]!.cancelUntil.toIso8601String()},
      );
    }
  }

  /// What the customer paid: the wallet part, plus the rest unless it is cash on delivery.
  int _paid(Order o) => o.paymentMethod == PaymentMethodCode.cod ? o.walletAmount : o.total;

  @override
  Future<CancelQuote> quote(String orderId) async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    final o = _order(orderId);
    _assertCancellable(o);
    final delivery = o.fulfilment == Fulfilment.delivery ? o.deliveryFee : 0;
    return CancelQuote(
      items: o.total - delivery,
      delivery: delivery,
      fee: 0,
      refund: _paid(o),
      originalAllowed: _paid(o) > o.walletAmount,
      cardLast4: o.cardLast4,
    );
  }

  @override
  Future<void> cancel(
    String orderId, {
    required CancelReason reason,
    required RefundDestination to,
    String? note,
    String? idempotencyKey,
  }) async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    final o = _order(orderId);
    _assertCancellable(o);
    final toWallet = to == RefundDestination.wallet ? _paid(o) : o.walletAmount;
    wallet.balance += toWallet;
    if (note != null && note.isNotEmpty) _cancelReasons[orderId] = note; // the API gives the reason's text
    _save(o.copyWith(status: OrderStatus.cancelled));
  }

  final _cancelReasons = <String, String>{};

  /// Two past orders of Al Falah (delivered a week ago, cancelled before that), for the order list.
  void _seed({required bool adha, required bool cooked}) {
    final created = now().toUtc();
    Order past(
      int daysAgo,
      String status,
      String productId,
      int quantity, {
      LocalizedText? cook,
      String? id,
      String? date,
      TimeWindow window = MockCheckoutRepository.window,
    }) {
      final card = [
        ...MockCatalogRepository.productList,
        ...MockCatalogRepository.adhaList,
      ].firstWhere((p) => p.id == productId);
      final at = created.subtract(Duration(days: daysAgo));
      final riyadh = at.add(const Duration(hours: 3));
      date ??= '${riyadh.year}-${riyadh.month.toString().padLeft(2, '0')}-${riyadh.day.toString().padLeft(2, '0')}';
      final price = card.minPriceHalalas!;
      final n = id != null ? 901 : (cook == null ? ++_count : 900);
      final o = Order(
        id: id ?? (cook == null ? 'o-$n' : 'o-cooked'),
        number: 'JZ-${date.substring(2).replaceAll('-', '')}-${n.toString().padLeft(4, '0')}',
        status: status,
        vendorId: card.vendorId,
        vendorName: card.vendorName!,
        fulfilment: Fulfilment.delivery,
        addressSnapshot: _seedAddress,
        deliveryDate: date,
        window: window,
        subtotal: price * quantity,
        discount: 0,
        deliveryFee: MockCartRepository.opsSettings.deliveryFee,
        total: price * quantity + MockCartRepository.opsSettings.deliveryFee,
        vatAmount: ((price * quantity + MockCartRepository.opsSettings.deliveryFee) * 15 + 57) ~/ 115,
        paymentMethod: PaymentMethodCode.mada,
        createdAt: at,
        items: [
          OrderItem(
            productId: card.id,
            sizeId: 'sz-default',
            name: card.name,
            quantity: quantity,
            unitPrice: price,
            lineTotal: price * quantity,
            image: card.coverUrl,
            cook: cook,
          ),
        ],
      );
      orders.add(o);
      _history[o.id] = [
        OrderStatusChange(OrderStatus.confirmed, at),
        OrderStatusChange(status, at.add(const Duration(hours: 6))),
      ];
      return o;
    }

    past(9, OrderStatus.cancelled, 'p-falah-naimi-mince', 3);
    past(7, OrderStatus.delivered, 'p-falah-naimi-whole', 1);

    // An open cooked order (orderType cooked) at the kitchen's `cooking` stage, KIT §5.6. Its own id keeps the
    // ids of the orders placed in tests.
    if (cooked) {
      final o = past(0, OrderStatus.preparing, 'p-falah-naimi-whole', 1, cook: const LocalizedText('كبسة', 'Kabsa'));
      _cookingJobs[o.id] = _cookingJob;
    }
    // An open Adha order (ADH #133) booked two weeks ago: Eid day's afternoon slot, cancellable until 48 h before it.
    if (adha) {
      const slot = TimeWindow('13:00', '17:00');
      past(14, OrderStatus.confirmed, 'p-falah-adha-naimi', 1, id: 'o-adha', date: '2027-05-16', window: slot);
      _adha['o-adha'] = adhaInfo('2027-05-16', 'a1b2c3d4-0000-4000-8000-000000000002', slot);
    }
  }

  static final _cookingJob = CookingJob(
    stage: CookingStage.cooking,
    kitchenName: const LocalizedText('مطبخ الريان', 'Al Rayyan Kitchen'),
    dueAt: DateTime.utc(2026, 12, 24, 13),
    stages: [
      CookingStep(CookingStage.preparing, DateTime.utc(2026, 12, 24, 6, 10)),
      CookingStep(CookingStage.atKitchen, DateTime.utc(2026, 12, 24, 8, 5)),
      CookingStep(CookingStage.cooking, DateTime.utc(2026, 12, 24, 9, 40)),
      const CookingStep(CookingStage.ready, null),
      const CookingStep(CookingStage.onTheWay, null),
    ],
  );

  final _cookingJobs = <String, CookingJob>{};

  static const _seedAddress = Address(
    id: 'a-seed',
    label: 'المنزل',
    point: GeoPoint(21.4058, 39.8656),
    isDefault: true,
    city: 'مكة المكرمة',
    district: 'حي العزيزية',
  );

  /// What is left to pay goes to [method]: COD and wallet settle at once (ORD-API-2 confirmation rules), a
  /// gateway method gets a new initiated payment and a next action.
  PlacedOrder _tender(Order order, String method, String key) {
    var o = order.copyWith(paymentMethod: method);
    PaymentAction? action;
    if (method == PaymentMethodCode.cod) {
      o = o.copyWith(status: codAutoConfirm ? OrderStatus.confirmed : OrderStatus.created);
    } else if (method == PaymentMethodCode.wallet) {
      // Wallet only: captured without the gateway, so the order is confirmed.
      o = o.copyWith(status: OrderStatus.confirmed);
    } else {
      final id = 'pay-${o.id}-${(_payments[o.id]?.length ?? 0) + 1}';
      final p = _Payment(id, method, o.total - o.walletAmount, key, returnUrl: '$returnBase/${o.id}/return');
      _payments.putIfAbsent(o.id, () => []).add(p);
      action = PaymentAction(
        paymentId: p.id,
        method: method,
        amount: p.amount,
        redirectUrl: '$hostedBase/${p.id}',
        returnUrl: p.returnUrl,
      );
    }
    _save(o);
    return PlacedOrder(order: o, nextAction: action);
  }

  /// The payment timeout job: an unpaid order past [paymentTimeout] is cancelled and its wallet part comes back.
  void _expire(Order o) {
    if (o.status != OrderStatus.pendingPayment || now().toUtc().difference(o.createdAt) < paymentTimeout) return;
    for (final p in _payments[o.id] ?? const <_Payment>[]) {
      if (p.status == PaymentStatus.initiated) p.status = PaymentStatus.cancelled;
    }
    _giveBack(o);
    _save(_order(o.id).copyWith(status: OrderStatus.cancelled));
  }

  void _giveBack(Order o) {
    if (o.walletAmount == 0) return;
    wallet.balance += o.walletAmount;
    _restored[o.id] = (_restored[o.id] ?? 0) + o.walletAmount;
    _save(o.copyWith(walletAmount: 0));
  }

  /// `GET /v1/customer/orders/:id` with its latest payment.
  Future<OrderPayment> status(String orderId) async {
    _expire(_order(orderId));
    final o = _order(orderId);
    return OrderPayment(
      order: o,
      paymentId: _payments[orderId]?.lastOrNull?.id,
      paymentStatus: _payments[orderId]?.lastOrNull?.status,
      walletRestored: _restored[orderId] ?? 0,
    );
  }

  /// A new payment for an unpaid order (a retry or another method), one per idempotency key.
  Future<PlacedOrder> retry({required String orderId, required String method, required String idempotencyKey}) async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    final known = _paymentByKey[idempotencyKey];
    if (known != null) return known;
    _expire(_order(orderId));
    final o = _order(orderId);
    if (o.status != OrderStatus.pendingPayment) throw const ApiError(code: PaymentError.orderNotPayable);
    final last = _payments[orderId]?.lastOrNull;
    if (last != null && last.status == PaymentStatus.captured) throw const ApiError(code: PaymentError.orderNotPayable);
    // Like a real gateway, an open payment is not cancelled by asking for another one (lead review A7).
    // The same method gets the open payment and its page back, as on the API; another method waits for it to end.
    if (last != null && last.status == PaymentStatus.initiated) {
      if (last.method != method) throw const ApiError(code: PaymentError.paymentInProgress);
      return _paymentByKey[idempotencyKey] = PlacedOrder(
        order: o,
        nextAction: PaymentAction(
          paymentId: last.id,
          method: last.method,
          amount: last.amount,
          redirectUrl: '$hostedBase/${last.id}',
          returnUrl: last.returnUrl,
        ),
      );
    }
    if (method == PaymentMethodCode.wallet) {
      if (wallet.balance < o.total - o.walletAmount) throw const ApiError(code: OrderError.walletInsufficient);
      wallet.balance -= o.total - o.walletAmount;
      _save(o.copyWith(walletAmount: o.total));
    }
    return _paymentByKey[idempotencyKey] = _tender(_order(orderId), method, idempotencyKey);
  }

  /// The fake provider's hosted page, at a payment's next action url.
  static const hostedBase = 'https://pay.mock.jazla.test/fake';

  /// Where the hosted page sends the customer back (the app's deep link, caught by the gateway step).
  static const returnBase = 'jazlah://checkout/pay';

  /// The fake provider's hosted page: the customer approves, declines or cancels at [url]; the provider records
  /// it (as its webhook would) and answers the redirect to the payment's return url. Null for an unknown page.
  String? hostedPage(String url, String choice) {
    final id = url.startsWith('$hostedBase/') ? url.substring(hostedBase.length + 1) : null;
    for (final MapEntry(key: orderId, value: list) in _payments.entries) {
      final p = list.where((p) => p.id == id).firstOrNull;
      if (p == null) continue;
      if (choice == 'cancel') {
        if (p.status == PaymentStatus.initiated) p.status = PaymentStatus.cancelled;
        _giveBack(_order(orderId));
      } else {
        decide(p.id, approve: choice == 'approve');
      }
      return '${p.returnUrl}?payment=${p.id}';
    }
    return null;
  }

  /// The fake provider's webhook: approves or declines [paymentId]. Amounts ending in 13 halalas are always
  /// declined, like the PAY-API-1 fake provider's test amounts. A decline gives the wallet part back.
  void decide(String paymentId, {required bool approve}) {
    for (final MapEntry(key: orderId, value: list) in _payments.entries) {
      final p = list.where((p) => p.id == paymentId).firstOrNull;
      if (p == null) continue;
      _expire(_order(orderId));
      if (p.status != PaymentStatus.initiated) return; // late, cancelled or already decided
      final ok = approve && p.amount % 100 != 13;
      p.status = ok ? PaymentStatus.captured : PaymentStatus.failed;
      if (ok) {
        _save(_order(orderId).copyWith(status: OrderStatus.confirmed)); // ORD-API-2: captured → confirmed
      } else {
        _giveBack(_order(orderId));
      }
      return;
    }
  }
}

class _Payment {
  _Payment(this.id, this.method, this.amount, this.key, {required this.returnUrl});

  final String returnUrl;
  final String id;
  final String method;
  final int amount;
  final String key;
  String status = PaymentStatus.initiated;
}

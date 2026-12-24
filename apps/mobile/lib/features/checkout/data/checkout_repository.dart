import 'dart:math';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/addresses/data/address_repository.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';

/// Checkout step 1 routes (SCH-API-1 / SCH-API-2). The server computes the days; the app only shows them.
abstract interface class CheckoutRepository {
  /// `paused` of `GET /v1/public/settings/client`.
  Future<OrderingPause> pause();

  /// `GET /v1/customer/checkout/days?method=` for the caller's cart. Throws FULFILMENT_NOT_SUPPORTED when an
  /// item (or the store) does not offer [method]. [addressId] (delivery only) lets the server match a kitchen to the
  /// address's zone before place-order.
  Future<List<CheckoutDay>> days(Fulfilment method, {String? addressId});

  /// `PATCH /v1/customer/cart/fulfilment`; answers the cart. Throws one of [FulfilmentError].
  Future<Cart> save(FulfilmentChoice choice);
}

/// `ops.cutoffs` of one order type: ordering for a day closes [leadDays] before it, at [time] (Riyadh `HH:mm`).
class Cutoff {
  const Cutoff({required this.leadDays, this.time});

  final int leadDays;
  final String? time;
}

/// The SCH-API-1 defaults and SCH-API-2 day rules in memory, for USE_MOCKS and tests, on top of the mock cart.
/// "Now" is Riyadh (UTC+3, no daylight saving) from the injectable [now].
// USE_MOCKS only (demos and tests); real builds use ApiCheckoutRepository.
class MockCheckoutRepository implements CheckoutRepository {
  MockCheckoutRepository(
    this.cart, {
    required this.addresses,
    DateTime Function()? now,
    this.paused = pausedByDefine,
    this.closed = const {3: null, 5: Fulfilment.delivery},
    this.full = const {2},
    this.pickupClosedWeekdays = const {DateTime.friday},
    this.adhaFullSlots = const {},
    AdhaRepository? adha,
    this.delay = const Duration(milliseconds: 300),
  }) : now = now ?? DateTime.now,
       adha = adha ?? MockAdhaRepository(delay: Duration.zero);

  final MockCartRepository cart;
  final AddressRepository addresses;

  /// The season the Adha days come from (the app's, so deactivating it shows here too).
  final AdhaRepository adha;
  final DateTime Function() now;
  final Duration delay;

  /// The QA pause switch: `--dart-define=MOCK_PAUSED=true`.
  static const pausedByDefine = bool.fromEnvironment('MOCK_PAUSED');
  bool paused;

  /// `ops.closedDays` as days after today → scope (null = delivery and pickup).
  final Map<int, Fulfilment?> closed;

  /// Days after today whose capacity is used up.
  final Set<int> full;

  /// The store's pickup hours skip these weekdays (VENDOR_CLOSED, pickup only).
  final Set<int> pickupClosedWeekdays;

  /// Season slots whose carcasses are all booked, on top of the mock season's (its Eid morning, contract §4.3).
  final Set<String> adhaFullSlots;

  /// `ops.cutoffs` defaults (adha comes with its own task).
  static const cutoffs = {
    'ready_meat': Cutoff(time: '12:00', leadDays: 0),
    'carcass': Cutoff(time: '20:00', leadDays: 1),
    'cooked': Cutoff(time: '18:00', leadDays: 1),
    'occasion': Cutoff(leadDays: 3),
  };
  static const horizonDays = 14;
  static const window = TimeWindow('16:00', '22:00');
  static const pauseMessage = OrderingPause(
    isPaused: true,
    messageAr: 'يمكنك تصفّح المتجر وإكمال الطلب عند استئناف الاستقبال.',
    messageEn: 'You can keep browsing and finish your order once we resume.',
  );

  Future<void> _wait() => delay > Duration.zero ? Future<void>.delayed(delay) : Future.value();

  static String _date(DateTime d) =>
      '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  /// The mock catalog has no cooked or occasion products: carcasses and ready meat.
  static String orderType(String productId) => MockProductRepository.isCarcass(productId) ? 'carcass' : 'ready_meat';

  @override
  Future<OrderingPause> pause() async {
    await _wait();
    return paused ? pauseMessage : const OrderingPause();
  }

  @override
  Future<List<CheckoutDay>> days(Fulfilment method, {String? addressId}) async {
    await _wait();
    final current = await cart.get();
    final ids = current.lines.map((l) => l.item.productId);
    for (final p in (await cart.products(ids)).values) {
      final f = p?.fulfilment;
      if (f != null && f != Fulfilment.both && f != method) throw const ApiError(code: FulfilmentError.notSupported);
    }
    if (method == Fulfilment.pickup && current.lines.isNotEmpty && current.pickup == null) {
      throw const ApiError(code: FulfilmentError.notSupported); // the store has no pickup
    }
    if (isAdha(current)) return _adhaDays(method, current);

    final riyadh = now().toUtc().add(const Duration(hours: 3));
    final today = DateTime.utc(riyadh.year, riyadh.month, riyadh.day);
    // The earliest day is the strictest order type's: today + leadDays, one more once its cutoff has passed.
    final types = {...ids.map(orderType)};
    var lead = 0;
    for (final type in types.isEmpty ? {'ready_meat'} : types) {
      final c = cutoffs[type]!;
      final [h, m] = [for (final p in (c.time ?? '24:00').split(':')) int.parse(p)];
      lead = max(lead, c.leadDays + (riyadh.isAfter(today.add(Duration(hours: h, minutes: m))) ? 1 : 0));
    }
    CheckoutDay at(int i) {
      final date = today.add(Duration(days: i));
      final String? reason;
      if (i >= horizonDays) {
        reason = DayReason.outsideHorizon; // the horizon counts from today
      } else if (i < lead) {
        reason = DayReason.pastCutoff;
      } else if (closed.containsKey(i) && (closed[i] == null || closed[i] == method)) {
        reason = DayReason.closed;
      } else if (method == Fulfilment.pickup && pickupClosedWeekdays.contains(date.weekday)) {
        reason = DayReason.vendorClosed;
      } else {
        reason = full.contains(i) ? DayReason.full : null;
      }
      return CheckoutDay(date: _date(date), available: reason == null, reason: reason, window: window);
    }

    return [for (var i = 0; i <= horizonDays; i++) at(i)];
  }

  @override
  Future<Cart> save(FulfilmentChoice choice) async {
    if (paused) {
      await _wait();
      throw const ApiError(code: FulfilmentError.orderingPaused);
    }
    final day = (await days(choice.method)).where((d) => d.date == choice.date).firstOrNull;
    if (choice.method == Fulfilment.delivery) {
      final address = (await addresses.list()).where((a) => a.id == choice.addressId).firstOrNull;
      if (address == null) throw const ApiError(code: 'NOT_FOUND');
      if (!address.covered) throw const ApiError(code: FulfilmentError.addressNotCovered);
    }
    final current = await cart.get();
    if (day == null || !day.available) {
      throw dayRefusal(day, adha: isAdha(current));
    }
    final slot = slotFor(choice, day, current);
    cart.fulfilment = FulfilmentChoice(
      method: choice.method,
      date: choice.date,
      addressId: choice.addressId,
      slotId: slot?.id,
      slot: slot?.window,
    );
    return cart.get();
  }

  /// An Adha cart: one with an Adha product (its `orderType`, adha.md §4.2 keeps it alone).
  static bool isAdha(Cart c) => c.lines.any((l) => MockCatalogRepository.isAdha(l.item.productId));

  /// The carcasses an Adha cart books: its Adha quantities (§4.3).
  static int carcasses(Cart c) =>
      c.lines.where((l) => MockCatalogRepository.isAdha(l.item.productId)).fold(0, (n, l) => n + l.item.quantity);

  /// The chosen slot of an Adha cart's [day] (§4.4): required and on that day, with room for the cart's carcasses;
  /// refused on an ordinary cart. Null for an ordinary cart.
  AdhaSlot? slotFor(FulfilmentChoice choice, CheckoutDay day, Cart c) {
    if (!isAdha(c)) {
      if (choice.slotId != null) throw const ApiError(code: AdhaError.slotRequired, details: {'reason': 'notAdhaCart'});
      return null;
    }
    final slot = day.slots.where((s) => s.id == choice.slotId).firstOrNull;
    if (slot == null) {
      throw ApiError(
        code: AdhaError.slotRequired,
        details: {'reason': choice.slotId == null ? 'missing' : 'notOnDate'},
      );
    }
    if (slot.remaining < carcasses(c)) {
      throw ApiError(code: FulfilmentError.dayFull, details: {'slotId': slot.id, 'remaining': slot.remaining});
    }
    return slot;
  }

  /// §4.3: the season days of the method (horizon, closed days and day capacity ignored), from [adha]; none while
  /// `adha` is off or the season inactive or closed (contract §1).
  Future<List<CheckoutDay>> _adhaDays(Fulfilment method, Cart c) async {
    if (!await cart.sellsAdha()) return const [];
    final season = await adha.days(vendorId: MockAdhaRepository.vendorId);
    return [
      for (final d in season.days)
        if (d.methods == Fulfilment.both || d.methods == method) _adhaDay(d, season.phase, c),
    ];
  }

  CheckoutDay _adhaDay(AdhaDay d, AdhaPhase phase, Cart c) {
    final slots = [
      for (final s in d.slots)
        adhaFullSlots.contains(s.id)
            ? AdhaSlot(id: s.id, start: s.start, end: s.end, capacity: s.capacity, remaining: 0, isAvailable: false)
            : s,
    ];
    final refused = {
      for (final cut in d.cuts)
        if (!cut.available) cut.cutId,
    };
    final reason = phase == AdhaPhase.closed
        ? DayReason.pastCutoff
        : !slots.any((s) => s.isAvailable)
        ? DayReason.full
        : c.lines.any((l) => refused.contains(l.item.cutId))
        ? DayReason.cutNotAllowed
        : !d.cookingAllowed && c.lines.any((l) => l.item.cookDishId != null)
        ? DayReason.cookingNotAllowed
        : null;
    return CheckoutDay(
      date: d.date,
      available: reason == null,
      reason: reason,
      window: TimeWindow(slots.first.start, slots.last.end),
      label: d.label,
      hijriDay: d.hijriDay,
      slots: slots,
    );
  }
}

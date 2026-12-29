import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/cart/data/api_cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/checkout/data/checkout_repository.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/product/domain/product.dart';

/// Checkout step 1 on the API: the pause from `GET /v1/public/settings/client` (SCH-API-1), the days from
/// `GET /v1/customer/checkout/days` and the save as `PATCH /v1/customer/cart/fulfilment` (SCH-API-2).
class ApiCheckoutRepository implements CheckoutRepository {
  ApiCheckoutRepository(this._api);

  final JazlaApi _api;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } catch (e) {
      throw ApiError.from(e);
    }
  }

  static FulfilmentMethod _method(Fulfilment m) =>
      m == Fulfilment.pickup ? FulfilmentMethod.pickup : FulfilmentMethod.delivery;

  @override
  Future<OrderingPause> pause() => _call(() async {
    final p = (await _api.getPublicSettingsApi().publicGetClientSettings()).data!.paused;
    return OrderingPause(isPaused: p.isPaused, messageAr: p.messageAr ?? '', messageEn: p.messageEn ?? '');
  });

  @override
  Future<List<CheckoutDay>> days(Fulfilment method, {String? addressId}) => _call(() async {
    final res = (await _api.getCustomerSchedulingApi().customerListCheckoutDays(
      method: _method(method),
      deliveryAddressId: method == Fulfilment.delivery ? addressId : null,
    )).data!;
    return checkoutDaysFrom(res);
  });

  @override
  Future<Cart> save(FulfilmentChoice choice) => _call(
    () async => cartFrom(
      (await _api.getCustomerCartApi().customerSetCartFulfilment(
        setCartFulfilmentDto: SetCartFulfilmentDto(
          method: _method(choice.method),
          addressId: choice.addressId,
          date: choice.date,
          // Required for an Adha cart, refused for an ordinary one (§4.4): the choice has one only for Adha.
          slotId: choice.slotId,
        ),
      )).data!,
    ),
  );
}

/// The ops settings the device cart needs, from `GET /v1/public/settings/client` (minimum order, delivery fee).
Future<CartSettings> clientCartSettings(JazlaApi api) async {
  try {
    final s = (await api.getPublicSettingsApi().publicGetClientSettings()).data!;
    return CartSettings(minOrder: s.minOrderHalalas, deliveryFee: s.deliveryFeeHalalas);
  } catch (e) {
    throw ApiError.from(e);
  }
}

/// The days of a checkout, or of a reserved animal (the same answer, animals.md §4.3).
List<CheckoutDay> checkoutDaysFrom(CheckoutDayListResponseDto res) => [
  for (final d in res.items)
    CheckoutDay(
      date: d.date,
      available: d.isAvailable,
      reason: d.reason?.value,
      window: d.window == null ? null : TimeWindow(d.window!.start, d.window!.end),
      // A season day of an Adha cart (adha.md §4.3); null on ordinary days.
      label: d.label == null ? null : text(d.label!),
      hijriDay: d.hijriDay,
      slots: [
        for (final s in d.slots ?? const <CheckoutSlotResponseDto>[])
          AdhaSlot(
            id: s.id,
            start: s.start,
            end: s.end,
            capacity: s.capacity,
            remaining: s.remaining,
            isAvailable: s.isAvailable,
          ),
      ],
    ),
];

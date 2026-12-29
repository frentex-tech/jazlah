import 'package:jazla_api/jazla_api.dart' as api;

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/animals/domain/animal.dart' show AnimalStatus;
import 'package:jazlah/features/cart/data/api_cart_repository.dart' show text;
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart' show paymentActionFrom;
import 'package:jazlah/features/visits/data/visits_repository.dart';
import 'package:jazlah/features/visits/domain/visit.dart';

/// Farm visits over the generated client (VIS-API-1 #166, visits.md §5.1–5.2).
class ApiVisitsRepository implements VisitsRepository {
  ApiVisitsRepository(api.JazlaApi client)
    : _public = client.getPublicVisitsApi(),
      _customer = client.getCustomerVisitsApi();

  final api.PublicVisitsApi _public;
  final api.CustomerVisitsApi _customer;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<CatalogPage<VisitVendor>> vendors({String? cursor}) => _call(() async {
    final p = (await _public.publicListVisitVendors(cursor: cursor)).data!;
    return CatalogPage([for (final v in p.items) _vendor(v)], p.nextCursor);
  });

  @override
  Future<VisitSlots> slots(String vendorId) => _call(() async {
    final s = (await _public.publicGetVisitSlots(id: vendorId)).data!;
    return VisitSlots(
      vendorId: s.vendorId,
      visitFeeHalalas: s.visitFeeHalalas,
      feeCreditAvailable: s.feeCreditAvailable,
      maxVisitorsPerBooking: s.maxVisitorsPerBooking,
      days: [
        for (final d in s.days)
          VisitSlotDay(
            date: d.date,
            closed: d.closed,
            slots: [
              for (final x in d.slots)
                VisitSlot(
                  start: x.start,
                  end: x.end,
                  capacity: x.capacity,
                  remaining: x.remaining,
                  available: x.available,
                ),
            ],
          ),
      ],
    );
  });

  @override
  Future<VisitPayResult> book({
    required String vendorId,
    required String date,
    required String start,
    required int visitors,
    required String idempotencyKey,
    String? method,
    String? locale,
  }) => _call(() async {
    final b = (await _customer.customerCreateVisitBooking(
      idempotencyKey: idempotencyKey,
      createVisitBookingDto: api.CreateVisitBookingDto(
        vendorId: vendorId,
        date: date,
        start: start,
        visitors: visitors,
        method: method == null ? null : _method(method),
        channel: api.CreateVisitBookingDtoChannelEnum.app,
        locale: locale == 'en' ? api.CreateVisitBookingDtoLocaleEnum.en : api.CreateVisitBookingDtoLocaleEnum.ar,
      ),
    )).data!;
    return _result(b);
  });

  @override
  Future<VisitPayResult> pay(String id, {required String method, required String idempotencyKey, String? locale}) =>
      _call(() async {
        final b = (await _customer.customerPayVisitBooking(
          id: id,
          idempotencyKey: idempotencyKey,
          payVisitBookingDto: api.PayVisitBookingDto(
            method: _method(method),
            channel: api.PayVisitBookingDtoChannelEnum.app,
            locale: locale == 'en' ? api.PayVisitBookingDtoLocaleEnum.en : api.PayVisitBookingDtoLocaleEnum.ar,
          ),
        )).data!;
        return _result(b);
      });

  @override
  Future<CatalogPage<VisitBooking>> mine(VisitsWhen when, {String? cursor}) => _call(() async {
    final p = (await _customer.customerListVisitBookings(cursor: cursor, when_: when.name)).data!;
    return CatalogPage([for (final b in p.items) visitBookingFrom(b)], p.nextCursor);
  });

  @override
  Future<VisitBooking> booking(String id) =>
      _call(() async => visitBookingFrom((await _customer.customerGetVisitBooking(id: id)).data!));

  @override
  Future<VisitBooking> cancel(String id, {String? reason}) => _call(
    () async => visitBookingFrom(
      (await _customer.customerCancelVisitBooking(
        id: id,
        cancelMyVisitBookingDto: api.CancelMyVisitBookingDto(reason: reason),
      )).data!,
    ),
  );

  static api.VisitPaymentMethod _method(String m) => api.VisitPaymentMethod.values.firstWhere(
    (v) => v.value == m,
    orElse: () => api.VisitPaymentMethod.unknownDefaultOpenApi,
  );

  static VisitPayResult _result(api.VisitBookingResponseDto b) {
    final booking = visitBookingFrom(b);
    // The hosted page only while the attempt is open (§3.4).
    return (booking: booking, next: booking.status == VisitStatus.pendingPayment ? booking.payment : null);
  }

  static VisitVendor _vendor(api.VisitVendorResponseDto v) => VisitVendor(
    id: v.id,
    name: text(v.name),
    logoUrl: v.logoUrl,
    coverImageUrl: v.coverImageUrl,
    ratingAverage: v.ratingAverage?.toDouble(),
    ratingCount: v.ratingCount ?? 0,
    city: v.city,
    isPlatform: v.isPlatform,
    visitFeeHalalas: v.visitFeeHalalas,
    feeCreditAvailable: v.feeCreditAvailable,
    farm: visitFarmFrom(v.farm),
  );
}

VisitFarm visitFarmFrom(api.VisitFarmResponseDto f) {
  final i = f.instructions;
  final ar = i?.ar;
  final en = i?.en;
  return VisitFarm(
    point: GeoPoint(f.latitude.toDouble(), f.longitude.toDouble()),
    address: f.address,
    directionsUrl: f.directionsUrl,
    // One language missing: the other one shows in both.
    instructions: ar == null && en == null ? null : LocalizedText(ar ?? en!, en ?? ar!),
    phone: f.phone,
  );
}

/// `VisitBookingResponseDto` as the app's [VisitBooking].
VisitBooking visitBookingFrom(api.VisitBookingResponseDto b) => VisitBooking(
  id: b.id,
  number: b.number,
  status: visitStatusOf(b.status.value),
  vendorId: b.vendor.id,
  vendorName: text(b.vendor.name),
  vendorLogoUrl: b.vendor.logoUrl,
  isPlatform: b.vendor.isPlatform,
  farm: b.farm == null ? null : visitFarmFrom(b.farm!),
  // A `date` field is parsed as local midnight: its calendar day is the Riyadh day sent.
  date: b.date.toIso8601String().substring(0, 10),
  start: b.start,
  end: b.end,
  startsAt: b.startsAt,
  visitors: b.visitors.toInt(),
  feeHalalas: b.feeHalalas.toInt(),
  feeCreditAvailable: b.feeCreditAvailable,
  feeCreditHalalas: b.feeCreditHalalas.toInt(),
  paidWith: switch (b.paidWith) {
    null || api.VisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi => null,
    final m => m.value,
  },
  feePaidAt: b.feePaidAt,
  payment: paymentActionFrom(b.payment),
  paymentExpiresAt: b.paymentExpiresAt,
  freeCancelUntil: b.freeCancelUntil,
  cancelledBy: switch (b.cancelledBy) {
    null || api.VisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi => null,
    final c => c.value,
  },
  cancelReason: b.cancelReason,
  refundHalalas: b.refundHalalas?.toInt(),
  refundStatus: switch (b.refundStatus) {
    null || api.VisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi => null,
    final r => r.value,
  },
  createdAt: b.createdAt,
  animals: [
    for (final a in b.animals ?? const <api.VisitBookingAnimalResponseDto>[])
      (
        id: a.id,
        number: a.number,
        status: AnimalStatus.values.firstWhere((s) => s.code == a.status.value, orElse: () => AnimalStatus.unknown),
        tagNumber: a.tagNumber,
        agreedPriceHalalas: a.agreedPriceHalalas,
      ),
  ],
  allowedActions: {
    for (final a in b.allowedActions)
      if (a == api.VisitBookingCustomerAction.pay)
        VisitAction.pay
      else if (a == api.VisitBookingCustomerAction.cancel)
        VisitAction.cancel,
  },
);

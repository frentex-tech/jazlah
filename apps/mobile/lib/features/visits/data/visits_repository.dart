import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/adha/domain/adha.dart' show riyadhDay;
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/visits/domain/visit.dart';

/// Farm visits (visits.md §5.1–5.2). Every call answers FEATURE_DISABLED while `visits` is off.
abstract interface class VisitsRepository {
  /// GET /v1/public/visit-vendors: the platform store first, then by Arabic name.
  Future<CatalogPage<VisitVendor>> vendors({String? cursor});

  /// GET /v1/public/vendors/:id/visit-slots: today and the next 13 days. NOT_FOUND for a vendor not offered.
  Future<VisitSlots> slots(String vendorId);

  /// POST /v1/customer/visits. [method] is ignored for a free visit. Free and wallet bookings answer `booked`;
  /// card and mada answer `pending_payment` with the hosted page. The same [idempotencyKey] answers that booking.
  Future<VisitPayResult> book({
    required String vendorId,
    required String date,
    required String start,
    required int visitors,
    required String idempotencyKey,
    String? method,
    String? locale,
  });

  /// POST …/:id/pay, from `pending_payment` only; the same method answers the open attempt.
  Future<VisitPayResult> pay(String id, {required String method, required String idempotencyKey, String? locale});

  /// GET /v1/customer/visits?when=: upcoming soonest first, past newest first.
  Future<CatalogPage<VisitBooking>> mine(VisitsWhen when, {String? cursor});

  /// GET /v1/customer/visits/:id.
  Future<VisitBooking> booking(String id);

  /// POST …/:id/cancel {reason?}: the refund follows §4.2; a repeat answers the same booking.
  Future<VisitBooking> cancel(String id, {String? reason});
}

/// The contract's JSON as a repository, for USE_MOCKS and tests. A paid visit is captured at once, or with
/// [redirectPayments] answers a hosted page that [settle] captures (the provider's webhook).
class MockVisitsRepository implements VisitsRepository {
  MockVisitsRepository({
    DateTime Function()? now,
    this.delay = const Duration(milliseconds: 400),
    this.redirectPayments = false,
    this.walletBalance = 20000,
  }) : now = now ?? DateTime.now;

  static const platformId = '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060';
  static const partnerId = '7a2d3b9f-5c2e-4d4f-8b88-2e3f40516171';
  static const maxVisitors = 10;
  static const _farm = VisitFarm(
    point: GeoPoint(24.7136, 46.6753),
    address: 'الخرج، طريق الرياض - الخرج، بعد جسر النعيرية',
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753',
    instructions: LocalizedText(
      'البوابة الخضراء بعد محطة الوقود. اتصل بالمشرف عند الوصول.',
      'The green gate after the petrol station. Call the supervisor when you arrive.',
    ),
    phone: '+966501112233',
  );
  static const List<VisitVendor> seededVendors = [
    VisitVendor(
      id: platformId,
      name: LocalizedText('مزرعة الوادي الأخضر', 'Green Valley Farm'),
      logoUrl: 'https://cdn.jazla-sa.com/vendors/6f1c2a8e/logo.png',
      isPlatform: true,
      visitFeeHalalas: 5000,
      feeCreditAvailable: true,
      ratingAverage: 4.8,
      ratingCount: 126,
      farm: _farm,
    ),
    VisitVendor(
      id: partnerId,
      name: LocalizedText('مزارع النخيل', 'Palm Farms'),
      city: 'القصيم',
      isPlatform: false,
      visitFeeHalalas: 0,
      feeCreditAvailable: false,
      farm: VisitFarm(
        point: GeoPoint(26.3592, 43.9818),
        directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=26.3592,43.9818',
      ),
    ),
  ];

  final DateTime Function() now;
  final Duration delay;
  final bool redirectPayments;

  /// What a wallet payment draws from (WALLET_INSUFFICIENT below the fee).
  int walletBalance;

  /// Tests set it to see every call fail with it.
  ApiError? fail;
  final _bookings = <String, _Booking>{};
  final _keys = <String, String>{};

  /// (vendorId, date, start) → seats taken.
  final _taken = <(String, String, String), int>{};
  var _next = 4821;

  DateTime get _now => now().toUtc();

  Future<void> _wait() async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    if (fail case final e?) throw e;
  }

  VisitVendor _vendor(String id) => seededVendors.firstWhere(
    (v) => v.id == id,
    orElse: () => throw const ApiError(code: 'NOT_FOUND'),
  );

  /// The slots of a day: Friday afternoon only, the third day full, the sixth closed (§8 defaults, D3).
  VisitSlotDay _day(String vendorId, int offset) {
    final date = riyadhDay(_now.add(Duration(days: offset)));
    final friday = DateTime.parse(date).weekday == DateTime.friday;
    if (offset == 5) return VisitSlotDay(date: date, closed: true, slots: const []);
    final times = [if (!friday) ('08:00', '11:00'), if (!friday) ('10:00', '12:00'), ('16:00', '19:00')];
    return VisitSlotDay(
      date: date,
      closed: false,
      slots: [
        for (final (start, end) in times)
          if (_startsAt(date, start).difference(_now).inMinutes >= 60)
            _slot(vendorId, date, start, end, capacity: 20, full: offset == 2),
      ],
    );
  }

  VisitSlot _slot(String vendorId, String date, String start, String end, {required int capacity, bool full = false}) {
    // The full day's seats went to other customers.
    final left = full ? 0 : capacity - (_taken[(vendorId, date, start)] ?? 0);
    return VisitSlot(start: start, end: end, capacity: capacity, remaining: left < 0 ? 0 : left, available: left > 0);
  }

  static DateTime _startsAt(String date, String hm) =>
      DateTime.parse('${date}T$hm:00.000Z').subtract(const Duration(hours: 3));

  @override
  Future<CatalogPage<VisitVendor>> vendors({String? cursor}) async {
    await _wait();
    return const CatalogPage(seededVendors, null);
  }

  @override
  Future<VisitSlots> slots(String vendorId) async {
    await _wait();
    final v = _vendor(vendorId);
    return VisitSlots(
      vendorId: v.id,
      visitFeeHalalas: v.visitFeeHalalas,
      feeCreditAvailable: v.feeCreditAvailable,
      maxVisitorsPerBooking: maxVisitors,
      days: [for (var i = 0; i < 14; i++) _day(v.id, i)],
    );
  }

  @override
  Future<VisitPayResult> book({
    required String vendorId,
    required String date,
    required String start,
    required int visitors,
    required String idempotencyKey,
    String? method,
    String? locale,
  }) async {
    await _wait();
    if (_keys[idempotencyKey] case final id?) return _result(_bookings[id]!);
    final v = _vendor(vendorId);
    if (visitors < 1 || visitors > maxVisitors) {
      throw const ApiError(code: 'VISIT_VISITORS_LIMIT', details: {'max': maxVisitors});
    }
    final day = [for (var i = 0; i < 14; i++) _day(v.id, i)].where((d) => d.date == date).firstOrNull;
    if (day == null) throw const ApiError(code: 'VISIT_SLOT_NOT_AVAILABLE', details: {'reason': 'out_of_range'});
    if (day.closed) throw const ApiError(code: 'VISIT_SLOT_NOT_AVAILABLE', details: {'reason': 'closed'});
    final slot = day.slots.where((s) => s.start == start).firstOrNull;
    if (slot == null) throw const ApiError(code: 'VISIT_SLOT_NOT_AVAILABLE', details: {'reason': 'no_slot'});
    final active = _bookings.values.where(
      (b) => b.vendor.id == v.id && b.date == date && b.start == start && b.active,
    );
    if (active.firstOrNull case final b?) {
      throw ApiError(code: 'VISIT_ALREADY_BOOKED', details: {'bookingId': b.id});
    }
    if (!slot.fits(visitors)) {
      throw ApiError(code: 'SLOT_FULL', details: {'date': date, 'start': start, 'remaining': slot.remaining});
    }
    final fee = v.visitFeeHalalas;
    if (fee > 0 && method == null) throw const ApiError(code: 'VALIDATION_FAILED');
    // §4.1: Apple Pay follows the order rule, refused until it ships.
    if (fee > 0 && method == PaymentMethodCode.applePay) throw const ApiError(code: 'PAYMENT_METHOD_NOT_AVAILABLE');
    if (fee > 0 && method == PaymentMethodCode.wallet && walletBalance < fee) {
      throw const ApiError(code: 'WALLET_INSUFFICIENT');
    }
    final at = _now;
    final b = _Booking(
      id: 'vb-$_next',
      number: 'VS-${_next++}',
      vendor: v,
      date: date,
      start: start,
      end: slot.end,
      visitors: visitors,
      createdAt: at,
    );
    _bookings[b.id] = b;
    _keys[idempotencyKey] = b.id;
    _taken[(v.id, date, start)] = (_taken[(v.id, date, start)] ?? 0) + visitors;
    if (fee == 0) {
      b.status = VisitStatus.booked;
    } else {
      _charge(b, method!);
    }
    return _result(b);
  }

  void _charge(_Booking b, String method) {
    if (method == PaymentMethodCode.wallet) {
      walletBalance -= b.fee;
      _capture(b, method);
    } else if (redirectPayments) {
      b
        ..status = VisitStatus.pendingPayment
        ..paymentExpiresAt = _now.add(const Duration(minutes: 15))
        ..action = PaymentAction(
          paymentId: 'pay-${b.id}',
          method: method,
          amount: b.fee,
          redirectUrl: 'https://pay.example.test/session/${b.id}',
          returnUrl: 'jazla://payments/return',
        );
    } else {
      _capture(b, method);
    }
  }

  void _capture(_Booking b, String method) => b
    ..status = VisitStatus.booked
    ..paidWith = method
    ..feePaidAt = _now
    ..paymentExpiresAt = null
    ..action = null;

  /// With [redirectPayments]: the webhook for the open attempt, captured ([paid]) or failed (the booking stays
  /// `pending_payment` with nothing to open).
  void settle(String id, {bool paid = true}) {
    final b = _bookings[id]!;
    if (b.status != VisitStatus.pendingPayment) return;
    if (paid) {
      _capture(b, b.action?.method ?? PaymentMethodCode.card);
    } else {
      b.action = null;
    }
  }

  /// Moves a booking on as the vendor or the jobs would (tests).
  void setStatus(String id, VisitStatus status) => _bookings[id]!.status = status;

  @override
  Future<VisitPayResult> pay(
    String id, {
    required String method,
    required String idempotencyKey,
    String? locale,
  }) async {
    await _wait();
    final b = _find(id);
    if (b.status != VisitStatus.pendingPayment) {
      throw ApiError(code: 'VISIT_ACTION_NOT_ALLOWED', details: {'status': b.status.name, 'action': 'pay'});
    }
    if (b.action case final open?) {
      if (open.method != method) throw ApiError(code: 'PAYMENT_IN_PROGRESS', details: {'paymentId': open.paymentId});
      return _result(b);
    }
    if (method == PaymentMethodCode.wallet && walletBalance < b.fee) {
      throw const ApiError(code: 'WALLET_INSUFFICIENT');
    }
    _charge(b, method);
    return _result(b);
  }

  @override
  Future<CatalogPage<VisitBooking>> mine(VisitsWhen when, {String? cursor}) async {
    await _wait();
    final today = riyadhDay(_now);
    final upcoming = _bookings.values.where((b) => b.active && b.date.compareTo(today) >= 0).toList()
      ..sort((a, b) => a.startsAt.compareTo(b.startsAt));
    final past = _bookings.values.where((b) => !upcoming.contains(b)).toList()
      ..sort((a, b) => b.startsAt.compareTo(a.startsAt));
    return CatalogPage([for (final b in when == VisitsWhen.upcoming ? upcoming : past) _view(b)], null);
  }

  @override
  Future<VisitBooking> booking(String id) async {
    await _wait();
    return _view(_find(id));
  }

  @override
  Future<VisitBooking> cancel(String id, {String? reason}) async {
    await _wait();
    final b = _find(id);
    if (b.status == VisitStatus.cancelled) return _view(b);
    if (!_actions(b).contains(VisitAction.cancel)) {
      throw ApiError(code: 'VISIT_ACTION_NOT_ALLOWED', details: {'status': b.status.name, 'action': 'cancel'});
    }
    final paid = b.paidWith != null;
    final refund = paid && !_now.isAfter(b.freeCancelUntil) ? b.fee : 0;
    b
      ..status = VisitStatus.cancelled
      ..cancelledBy = 'customer'
      ..cancelReason = reason
      ..action = null
      ..paymentExpiresAt = null
      ..refund = refund
      ..refundStatus = refund == 0 ? null : (b.paidWith == PaymentMethodCode.wallet ? 'refunded' : 'pending');
    if (b.paidWith == PaymentMethodCode.wallet) walletBalance += refund;
    _taken[(b.vendor.id, b.date, b.start)] = (_taken[(b.vendor.id, b.date, b.start)] ?? 0) - b.visitors;
    return _view(b);
  }

  _Booking _find(String id) => _bookings[id] ?? (throw const ApiError(code: 'NOT_FOUND'));

  Set<VisitAction> _actions(_Booking b) => {
    if (b.status == VisitStatus.pendingPayment) VisitAction.pay,
    if ((b.status == VisitStatus.pendingPayment || b.status == VisitStatus.booked) && _now.isBefore(b.startsAt))
      VisitAction.cancel,
  };

  VisitPayResult _result(_Booking b) => (booking: _view(b), next: b.action);

  VisitBooking _view(_Booking b) {
    final phone = b.active ? b.vendor.farm?.phone : null;
    final farm = b.vendor.farm;
    return VisitBooking(
      id: b.id,
      number: b.number,
      status: b.status,
      vendorId: b.vendor.id,
      vendorName: b.vendor.name,
      vendorLogoUrl: b.vendor.logoUrl,
      isPlatform: b.vendor.isPlatform,
      farm: farm == null
          ? null
          : VisitFarm(
              point: farm.point,
              address: farm.address,
              directionsUrl: farm.directionsUrl,
              instructions: farm.instructions,
              phone: phone,
            ),
      date: b.date,
      start: b.start,
      end: b.end,
      startsAt: b.startsAt,
      visitors: b.visitors,
      feeHalalas: b.fee,
      feeCreditAvailable: b.vendor.feeCreditAvailable,
      feeCreditHalalas:
          b.vendor.feeCreditAvailable &&
              b.paidWith != null &&
              (b.status == VisitStatus.checkedIn || b.status == VisitStatus.completed)
          ? b.fee
          : 0,
      paidWith: b.paidWith,
      feePaidAt: b.feePaidAt,
      payment: b.action,
      paymentExpiresAt: b.paymentExpiresAt,
      freeCancelUntil: b.freeCancelUntil,
      cancelledBy: b.cancelledBy,
      cancelReason: b.cancelReason,
      refundHalalas: b.status == VisitStatus.cancelled || b.status == VisitStatus.expired ? b.refund : null,
      refundStatus: b.refundStatus,
      createdAt: b.createdAt,
      allowedActions: _actions(b),
    );
  }
}

class _Booking {
  _Booking({
    required this.id,
    required this.number,
    required this.vendor,
    required this.date,
    required this.start,
    required this.end,
    required this.visitors,
    required this.createdAt,
  });

  final String id;
  final String number;
  final VisitVendor vendor;
  final String date;
  final String start;
  final String end;
  final int visitors;
  final DateTime createdAt;
  VisitStatus status = VisitStatus.booked;
  String? paidWith;
  DateTime? feePaidAt;
  DateTime? paymentExpiresAt;
  PaymentAction? action;
  String? cancelledBy;
  String? cancelReason;
  int refund = 0;
  String? refundStatus;

  int get fee => vendor.visitFeeHalalas;
  DateTime get startsAt => MockVisitsRepository._startsAt(date, start);
  DateTime get freeCancelUntil => startsAt.subtract(const Duration(hours: 24));
  bool get active => const {VisitStatus.pendingPayment, VisitStatus.booked, VisitStatus.checkedIn}.contains(status);
}

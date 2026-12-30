/// Occasion requests (ذبائح المناسبات), shaped like the contract JSON (docs/contracts/v11-part3/occasions.md §5).
/// Money is integer halalas, VAT included: `vatHalalas` is informational and never added on top. Days are Riyadh
/// `yyyy-MM-dd`; timestamps are UTC. The `fromJson` factories read the contract JSON, so the mock and the API mapping
/// share one shape.
library;

import 'package:flutter/foundation.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';

typedef Json = Map<String, dynamic>;

LocalizedText _text(Object? j) {
  final m = j! as Map;
  final ar = m['ar'] as String?;
  final en = m['en'] as String?;
  return LocalizedText(ar ?? en ?? '', en ?? ar ?? '');
}

LocalizedText? _textOrNull(Object? j) => j == null ? null : _text(j);

/// `{ar, en}`, or one plain string for both languages.
LocalizedText _textOrPlain(Object? j) => j is Map ? _text(j) : LocalizedText(j! as String, j as String);
DateTime? _time(Object? j) => j == null ? null : DateTime.parse(j as String).toUtc();
List<Json> _list(Object? j) => [for (final e in (j as List?) ?? const []) (e as Map).cast<String, dynamic>()];
int? _int(Object? j) => (j as num?)?.toInt();

/// The request's status (§3). [unknown] is a value this app does not know: it offers nothing.
enum OccasionStatus {
  needsQuote('needs_quote'),
  quoted('quoted'),
  accepted('accepted'),
  depositPaid('deposit_paid'),
  scheduled('scheduled'),
  fulfilled('fulfilled'),
  cancelled('cancelled'),
  expired('expired'),
  unknown('unknown');

  const OccasionStatus(this.code);

  final String code;

  static OccasionStatus from(String? code) =>
      values.firstWhere((s) => s.code == code && s != unknown, orElse: () => unknown);
}

/// A customer action in `allowedActions` / `nextAction`.
enum OccasionAction {
  accept('accept'),
  requestChange('request_change'),
  payDeposit('pay_deposit'),
  payFull('pay_full'),
  payBalance('pay_balance'),
  chooseCodBalance('choose_cod_balance'),
  cancel('cancel');

  const OccasionAction(this.code);

  final String code;

  static OccasionAction? from(String? code) => values.where((a) => a.code == code).firstOrNull;

  /// The known actions of a JSON list; unknown ones (admin actions, newer ones) are dropped.
  static List<OccasionAction> listFrom(Object? j) => [for (final c in (j as List?) ?? const []) ?from(c as String?)];
}

enum OccasionFulfilment {
  delivery('delivery'),
  pickup('pickup');

  const OccasionFulfilment(this.code);

  final String code;

  static OccasionFulfilment from(String? code) => code == 'pickup' ? pickup : delivery;
}

enum OccasionDayStatus {
  available('available'),
  full('full'),
  closed('closed');

  const OccasionDayStatus(this.code);

  final String code;

  // An unknown status can't be booked.
  static OccasionDayStatus from(String? code) => values.firstWhere((s) => s.code == code, orElse: () => closed);
}

/// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational).
enum BreakdownKind {
  line('line'),
  cook('cook'),
  services('services'),
  delivery('delivery'),
  vat('vat'),
  unknown('unknown');

  const BreakdownKind(this.code);

  final String code;

  static BreakdownKind from(String? code) =>
      values.firstWhere((k) => k.code == code && k != unknown, orElse: () => unknown);
}

enum OccasionPaymentPartKind {
  deposit('deposit'),
  balance('balance'),
  full('full');

  const OccasionPaymentPartKind(this.code);

  final String code;

  static OccasionPaymentPartKind from(String? code) => values.firstWhere((p) => p.code == code, orElse: () => full);
}

/// `locked` (not payable yet), `due`, `pending` (an attempt is open), `paid`, `cod` (balance in cash), `refunded`, `void` (a
/// COD balance of a cancelled request: nothing to collect).
enum OccasionPartStatus {
  locked('locked'),
  due('due'),
  pending('pending'),
  paid('paid'),
  cod('cod'),
  refunded('refunded'),
  voided('void');

  const OccasionPartStatus(this.code);

  final String code;

  // An unknown status is not payable.
  static OccasionPartStatus from(String? code) => values.firstWhere((s) => s.code == code, orElse: () => locked);
}

/// Why a request waits for an admin: `carcasses`, `amount`, `notes`, `change_request`; null when auto-quoted.
abstract final class OccasionReviewReason {
  static const carcasses = 'carcasses';
  static const amount = 'amount';
  static const notes = 'notes';
  static const changeRequest = 'change_request';
}

/// An arrival window, `HH:mm` Riyadh. A record, so two windows compare by value.
typedef ArrivalWindow = ({String start, String end});

ArrivalWindow windowFromJson(Object? j) {
  final m = j! as Map;
  return (start: m['start'] as String, end: m['end'] as String);
}

Json windowToJson(ArrivalWindow w) => {'start': w.start, 'end': w.end};

@immutable
class OccasionType {
  const OccasionType({required this.id, required this.code, required this.name, this.description, this.imageUrl});

  factory OccasionType.fromJson(Json j) => OccasionType(
    id: j['id'] as String,
    code: j['code'] as String,
    name: _text(j['name']),
    description: _textOrNull(j['description']),
    imageUrl: j['imageUrl'] as String?,
  );

  final String id;

  /// `wedding`, `aqiqah`, `funeral`, `eid`, `other`.
  final String code;
  final LocalizedText name;

  /// Null on the type inside a request or list item.
  final LocalizedText? description;
  final String? imageUrl;
}

@immutable
class OccasionPickupPoint {
  const OccasionPickupPoint({required this.name, required this.address, this.latitude, this.longitude});

  factory OccasionPickupPoint.fromJson(Json j) => OccasionPickupPoint(
    name: _textOrPlain(j['name']),
    address: _textOrPlain(j['address']),
    latitude: (j['latitude'] as num?)?.toDouble(),
    longitude: (j['longitude'] as num?)?.toDouble(),
  );

  final LocalizedText name;
  final LocalizedText address;
  final double? latitude;
  final double? longitude;
}

@immutable
class AvailabilityDay {
  const AvailabilityDay({required this.date, required this.status, required this.remaining});

  factory AvailabilityDay.fromJson(Json j) => AvailabilityDay(
    date: j['date'] as String,
    status: OccasionDayStatus.from(j['status'] as String?),
    remaining: _int(j['remaining']) ?? 0,
  );

  /// Riyadh `yyyy-MM-dd`.
  final String date;
  final OccasionDayStatus status;
  final int remaining;
}

/// `GET /v1/customer/occasions/availability`. `covered: false` (address outside every zone) has no days.
@immutable
class Availability {
  const Availability({
    required this.covered,
    required this.earliestDate,
    required this.days,
    required this.arrivalWindows,
    this.pickupPoint,
  });

  factory Availability.fromJson(Json j) => Availability(
    covered: j['covered'] as bool,
    earliestDate: j['earliestDate'] as String?,
    days: [for (final d in _list(j['days'])) AvailabilityDay.fromJson(d)],
    arrivalWindows: [for (final w in _list(j['arrivalWindows'])) windowFromJson(w)],
    pickupPoint: j['pickupPoint'] == null ? null : OccasionPickupPoint.fromJson((j['pickupPoint'] as Map).cast()),
  );

  final bool covered;

  /// Riyadh `yyyy-MM-dd`; null when not covered.
  final String? earliestDate;
  final List<AvailabilityDay> days;
  final List<ArrivalWindow> arrivalWindows;

  /// Set for pickup only.
  final OccasionPickupPoint? pickupPoint;
}

/// One line of the request body. Cut, packaging and exclusions are optional: the server takes the product's first.
@immutable
class OccasionLineInput {
  const OccasionLineInput({
    required this.productId,
    required this.sizeId,
    required this.quantity,
    this.cuttingStyleId,
    this.packaging,
    this.exclusionItemIds = const [],
    this.cookDishId,
  });

  final String productId;
  final String sizeId;
  final int quantity;
  final String? cuttingStyleId;

  /// The packaging kind (`vacuum`, `trays`…), as the product sends it.
  final String? packaging;
  final List<String> exclusionItemIds;
  final String? cookDishId;

  Json toJson() => {
    'productId': productId,
    'sizeId': sizeId,
    'quantity': quantity,
    'cuttingStyleId': cuttingStyleId,
    'packaging': packaging,
    'exclusionItemIds': exclusionItemIds,
    'cookDishId': cookDishId,
  };
}

/// The body of `POST /v1/customer/occasions/estimate`: only [lines] is required; every other field is checked by the
/// server only when sent, so the details step prices before the day and place are picked (§5.1).
@immutable
class OccasionEstimateInput {
  const OccasionEstimateInput({
    required this.lines,
    this.fulfilment,
    this.addressId,
    this.eventDate,
    this.window,
    this.notes,
  });

  final List<OccasionLineInput> lines;

  /// Null prices as delivery (the server's default).
  final OccasionFulfilment? fulfilment;
  final String? addressId;
  final String? eventDate;
  final ArrivalWindow? window;

  /// Not empty → `needsQuote` with `reviewReason: notes`, as on POST.
  final String? notes;

  int get carcasses => lines.fold(0, (n, l) => n + l.quantity);
  bool get hasCookDish => lines.any((l) => l.cookDishId != null);

  Json toJson() => {
    'lines': [for (final l in lines) l.toJson()],
    if (fulfilment != null) 'fulfilment': fulfilment!.code,
    'addressId': ?addressId,
    'eventDate': ?eventDate,
    if (window != null) 'window': windowToJson(window!),
    'notes': ?notes,
  };
}

/// The body of `POST /v1/customer/occasions`.
@immutable
class OccasionRequestInput {
  const OccasionRequestInput({
    required this.typeId,
    required this.hostName,
    required this.eventDate,
    required this.window,
    required this.fulfilment,
    required this.lines,
    this.guestCount,
    this.addressId,
    this.locationNote,
    this.notes,
  });

  final String typeId;
  final String hostName;
  final int? guestCount;

  /// Riyadh `yyyy-MM-dd`.
  final String eventDate;
  final ArrivalWindow window;
  final OccasionFulfilment fulfilment;

  /// Required for delivery; not sent for pickup.
  final String? addressId;
  final String? locationNote;
  final List<OccasionLineInput> lines;
  final String? notes;

  int get carcasses => lines.fold(0, (n, l) => n + l.quantity);

  /// Pickup is refused for a line with a cook dish (FULFILMENT_NOT_SUPPORTED): the form disables it.
  bool get hasCookDish => lines.any((l) => l.cookDishId != null);

  /// The priced part of this body, as the estimate takes it.
  OccasionEstimateInput get priced => OccasionEstimateInput(
    lines: lines,
    fulfilment: fulfilment,
    addressId: fulfilment == OccasionFulfilment.delivery ? addressId : null,
    eventDate: eventDate,
    window: window,
    notes: notes,
  );

  Json toJson() {
    String? blank(String? s) => (s == null || s.trim().isEmpty) ? null : s.trim();
    return {
      'typeId': typeId,
      'hostName': hostName.trim(),
      'guestCount': guestCount,
      'eventDate': eventDate,
      'window': windowToJson(window),
      'fulfilment': fulfilment.code,
      'addressId': fulfilment == OccasionFulfilment.delivery ? addressId : null,
      'locationNote': blank(locationNote),
      'lines': [for (final l in lines) l.toJson()],
      'notes': blank(notes),
    };
  }
}

/// A line as the API answers it (estimate, detail).
@immutable
class OccasionLine {
  const OccasionLine({
    required this.productId,
    required this.name,
    required this.sizeId,
    required this.quantity,
    required this.estimateUnitPriceHalalas,
    required this.unitPriceHalalas,
    required this.cookExtraHalalas,
    required this.totalHalalas,
    this.id,
    this.imageUrl,
    this.sizeGrams,
    this.sizeTag,
    this.cuttingId,
    this.cuttingName,
    this.packaging,
    this.exclusions = const [],
    this.cookDish,
  });

  factory OccasionLine.fromJson(Json j) {
    final size = (j['size'] as Map).cast<String, dynamic>();
    final cut = (j['cutting'] as Map?)?.cast<String, dynamic>();
    final dish = (j['cookDish'] as Map?)?.cast<String, dynamic>();
    return OccasionLine(
      id: j['id'] as String?,
      productId: j['productId'] as String,
      name: _text(j['name']),
      imageUrl: j['imageUrl'] as String?,
      sizeId: size['id'] as String,
      sizeGrams: _int(size['approxWeightGrams']),
      sizeTag: _textOrNull(size['tag']),
      cuttingId: cut?['id'] as String?,
      cuttingName: _textOrNull(cut?['name']),
      packaging: j['packaging'] as String?,
      exclusions: [for (final e in _list(j['exclusions'])) _text(e['name'])],
      cookDish: dish == null ? null : Dish(id: (dish['id'] ?? dish['dishId']) as String, name: _text(dish['name'])),
      quantity: _int(j['quantity'])!,
      estimateUnitPriceHalalas: _int(j['estimateUnitPriceHalalas'])!,
      unitPriceHalalas: _int(j['unitPriceHalalas'])!,
      cookExtraHalalas: _int(j['cookExtraHalalas']) ?? 0,
      totalHalalas: _int(j['totalHalalas'])!,
    );
  }

  /// Null in an estimate (nothing is stored).
  final String? id;
  final String productId;
  final LocalizedText name;
  final String? imageUrl;
  final String sizeId;
  final int? sizeGrams;
  final LocalizedText? sizeTag;
  final String? cuttingId;
  final LocalizedText? cuttingName;
  final String? packaging;
  final List<LocalizedText> exclusions;
  final Dish? cookDish;
  final int quantity;
  final int estimateUnitPriceHalalas;

  /// The quoted unit price (the admin's `carcassUnitHalalas` replaces it).
  final int unitPriceHalalas;

  /// The dish extra for the whole line (per animal × quantity).
  final int cookExtraHalalas;
  final int totalHalalas;
}

@immutable
class BreakdownLine {
  const BreakdownLine({required this.kind, required this.label, required this.amountHalalas});

  factory BreakdownLine.fromJson(Json j) => BreakdownLine(
    kind: BreakdownKind.from(j['kind'] as String?),
    label: _text(j['label']),
    amountHalalas: _int(j['amountHalalas'])!,
  );

  final BreakdownKind kind;

  /// The API's text, e.g. «شامل ضريبة القيمة المضافة 15%» on the `vat` line.
  final LocalizedText label;
  final int amountHalalas;
}

/// `POST /v1/customer/occasions/estimate`: nothing is stored.
@immutable
class OccasionEstimate {
  const OccasionEstimate({
    required this.lines,
    required this.breakdown,
    required this.totalHalalas,
    required this.vatHalalas,
    required this.depositPct,
    required this.depositHalalas,
    required this.balanceHalalas,
    required this.needsQuote,
    this.reviewReason,
  });

  factory OccasionEstimate.fromJson(Json j) => OccasionEstimate(
    lines: [for (final l in _list(j['lines'])) OccasionLine.fromJson(l)],
    breakdown: [for (final b in _list(j['breakdown'])) BreakdownLine.fromJson(b)],
    totalHalalas: _int(j['totalHalalas'])!,
    vatHalalas: _int(j['vatHalalas'])!,
    depositPct: _int(j['depositPct'])!,
    depositHalalas: _int(j['depositHalalas'])!,
    balanceHalalas: _int(j['balanceHalalas'])!,
    needsQuote: j['needsQuote'] as bool,
    reviewReason: j['reviewReason'] as String?,
  );

  final List<OccasionLine> lines;
  final List<BreakdownLine> breakdown;
  final int totalHalalas;
  final int vatHalalas;
  final int depositPct;
  final int depositHalalas;
  final int balanceHalalas;
  final bool needsQuote;

  /// An [OccasionReviewReason]; null when it would be auto-quoted.
  final String? reviewReason;
}

@immutable
class OccasionQuote {
  const OccasionQuote({
    required this.servicesHalalas,
    required this.deliveryHalalas,
    this.carcassUnitHalalas,
    this.note,
    this.quotedAt,
    this.expiresAt,
  });

  factory OccasionQuote.fromJson(Json j) => OccasionQuote(
    carcassUnitHalalas: _int(j['carcassUnitHalalas']),
    servicesHalalas: _int(j['servicesHalalas']) ?? 0,
    deliveryHalalas: _int(j['deliveryHalalas']) ?? 0,
    note: j['note'] as String?,
    quotedAt: _time(j['quotedAt']),
    expiresAt: _time(j['expiresAt']),
  );

  /// Null on an automatic quote.
  final int? carcassUnitHalalas;
  final int servicesHalalas;
  final int deliveryHalalas;

  /// The admin's note to the customer.
  final String? note;
  final DateTime? quotedAt;
  final DateTime? expiresAt;
}

@immutable
class OccasionPaymentPart {
  const OccasionPaymentPart({
    required this.part,
    required this.status,
    required this.amountHalalas,
    this.refundedHalalas = 0,
    this.method,
    this.paidAt,
    this.opensAt,
  });

  factory OccasionPaymentPart.fromJson(Json j) => OccasionPaymentPart(
    part: OccasionPaymentPartKind.from(j['part'] as String?),
    status: OccasionPartStatus.from(j['status'] as String?),
    amountHalalas: _int(j['amountHalalas'])!,
    refundedHalalas: _int(j['refundedHalalas']) ?? 0,
    method: j['method'] as String?,
    paidAt: _time(j['paidAt']),
    opensAt: _time(j['opensAt']),
  );

  final OccasionPaymentPartKind part;
  final OccasionPartStatus status;
  final int amountHalalas;
  final int refundedHalalas;

  /// The method that paid (`mada`, `card`), or `cod`.
  final String? method;
  final DateTime? paidAt;
  final DateTime? opensAt;
}

/// A refund row of the request's order: `destination` `original` (the card) or `wallet`; `status` `pending`,
/// `succeeded` or `failed`.
@immutable
class OccasionRefund {
  const OccasionRefund({
    required this.id,
    required this.amountHalalas,
    required this.destination,
    required this.status,
    required this.createdAt,
  });

  factory OccasionRefund.fromJson(Json j) => OccasionRefund(
    id: j['id'] as String,
    amountHalalas: _int(j['amountHalalas'])!,
    destination: j['destination'] as String,
    status: j['status'] as String,
    createdAt: _time(j['createdAt'])!,
  );

  final String id;
  final int amountHalalas;
  final String destination;
  final String status;
  final DateTime createdAt;
}

/// The address snapshot made at `POST`.
@immutable
class OccasionAddress {
  const OccasionAddress({required this.text, this.savedAddressId, this.label, this.city, this.district});

  factory OccasionAddress.fromJson(Json j) => OccasionAddress(
    savedAddressId: j['savedAddressId'] as String?,
    label: j['label'] as String?,
    city: j['city'] as String?,
    district: j['district'] as String?,
    text: j['text'] as String? ?? '',
  );

  final String? savedAddressId;
  final String? label;
  final String? city;
  final String? district;
  final String text;
}

@immutable
class OccasionTimelineEvent {
  const OccasionTimelineEvent({required this.kind, required this.at, required this.actorType, this.note});

  factory OccasionTimelineEvent.fromJson(Json j) => OccasionTimelineEvent(
    kind: j['kind'] as String,
    at: _time(j['at'])!,
    actorType: (j['actor'] as Map?)?['type'] as String? ?? 'system',
    note: j['note'] as String?,
  );

  /// `created`, `quoted`, `change_requested`, `accepted`, `expired`, `deposit_paid`, `balance_paid`, `paid_full`,
  /// `balance_cod`, `balance_overdue`, `fulfilled`, `cancelled`, `rejected`.
  final String kind;
  final DateTime at;

  /// `customer`, `admin` or `system`.
  final String actorType;
  final String? note;
}

/// `GET /v1/customer/occasions/:id` (§5.3), and the answer of every action.
@immutable
class OccasionDetail {
  const OccasionDetail({
    required this.id,
    required this.number,
    required this.status,
    required this.type,
    required this.summary,
    required this.hostName,
    required this.carcasses,
    required this.eventDate,
    required this.window,
    required this.fulfilment,
    required this.lines,
    required this.breakdown,
    required this.estimateHalalas,
    required this.totalHalalas,
    required this.vatHalalas,
    required this.createdAt,
    this.guestCount,
    this.address,
    this.pickupPoint,
    this.locationNote,
    this.notes,
    this.quotedHalalas,
    this.reviewReason,
    this.changeRequestNote,
    this.quote,
    this.quoteExpiresAt,
    this.depositPct,
    this.depositHalalas,
    this.balanceHalalas,
    this.prepaidHalalas = 0,
    this.balanceOpensAt,
    this.balanceDueAt,
    this.balanceMethod,
    this.payments = const [],
    this.paymentMethods = const [],
    this.refunds = const [],
    this.refundOnCancelHalalas,
    this.allowedActions = const [],
    this.orderId,
    this.orderNumber,
    this.cancelledBy,
    this.cancelReason,
    this.timeline = const [],
  });

  factory OccasionDetail.fromJson(Json j) => OccasionDetail(
    id: j['id'] as String,
    number: j['number'] as String,
    status: OccasionStatus.from(j['status'] as String?),
    type: OccasionType.fromJson((j['type'] as Map).cast()),
    summary: _text(j['summary']),
    hostName: j['hostName'] as String,
    guestCount: _int(j['guestCount']),
    carcasses: _int(j['carcasses'])!,
    eventDate: j['eventDate'] as String,
    window: windowFromJson(j['window']),
    fulfilment: OccasionFulfilment.from(j['fulfilment'] as String?),
    address: j['address'] == null ? null : OccasionAddress.fromJson((j['address'] as Map).cast()),
    pickupPoint: j['pickupPoint'] == null ? null : OccasionPickupPoint.fromJson((j['pickupPoint'] as Map).cast()),
    locationNote: j['locationNote'] as String?,
    notes: j['notes'] as String?,
    lines: [for (final l in _list(j['lines'])) OccasionLine.fromJson(l)],
    breakdown: [for (final b in _list(j['breakdown'])) BreakdownLine.fromJson(b)],
    estimateHalalas: _int(j['estimateHalalas'])!,
    quotedHalalas: _int(j['quotedHalalas']),
    totalHalalas: _int(j['totalHalalas'])!,
    vatHalalas: _int(j['vatHalalas'])!,
    reviewReason: j['reviewReason'] as String?,
    changeRequestNote: j['changeRequestNote'] as String?,
    quote: j['quote'] == null ? null : OccasionQuote.fromJson((j['quote'] as Map).cast()),
    quoteExpiresAt: _time(j['quoteExpiresAt']),
    depositPct: _int(j['depositPct']),
    depositHalalas: _int(j['depositDueHalalas'] ?? j['depositHalalas']),
    balanceHalalas: _int(j['balanceDueHalalas'] ?? j['balanceHalalas']),
    prepaidHalalas: _int(j['prepaidHalalas']) ?? 0,
    balanceOpensAt: _time(j['balanceOpensAt']),
    balanceDueAt: _time(j['balanceDueAt']),
    balanceMethod: j['balanceMethod'] as String?,
    payments: [for (final p in _list(j['payments'])) OccasionPaymentPart.fromJson(p)],
    paymentMethods: [for (final m in (j['paymentMethods'] as List?) ?? const []) m as String],
    refunds: [for (final r in _list(j['refunds'])) OccasionRefund.fromJson(r)],
    refundOnCancelHalalas: _int(j['refundOnCancelHalalas']),
    allowedActions: OccasionAction.listFrom(j['allowedActions']),
    orderId: j['orderId'] as String?,
    orderNumber: j['orderNumber'] as String?,
    cancelledBy: j['cancelledBy'] as String?,
    cancelReason: j['cancelReason'] as String?,
    timeline: [for (final t in _list(j['timeline'])) OccasionTimelineEvent.fromJson(t)],
    createdAt: _time(j['createdAt'])!,
  );

  final String id;

  /// `OC-1042`.
  final String number;
  final OccasionStatus status;
  final OccasionType type;

  /// «2 × خروف نعيمي».
  final LocalizedText summary;
  final String hostName;
  final int? guestCount;
  final int carcasses;

  /// Riyadh `yyyy-MM-dd`.
  final String eventDate;
  final ArrivalWindow window;
  final OccasionFulfilment fulfilment;

  /// Null for pickup.
  final OccasionAddress? address;

  /// Set for pickup.
  final OccasionPickupPoint? pickupPoint;
  final String? locationNote;
  final String? notes;
  final List<OccasionLine> lines;
  final List<BreakdownLine> breakdown;
  final int estimateHalalas;

  /// Null while `needs_quote`.
  final int? quotedHalalas;

  /// The quote, or the estimate while `needs_quote`.
  final int totalHalalas;
  final int vatHalalas;
  final String? reviewReason;
  final String? changeRequestNote;

  /// Null while `needs_quote`.
  final OccasionQuote? quote;
  final DateTime? quoteExpiresAt;

  /// These three are null until quoted. With a linked animal, the amounts left after what it prepaid.
  final int? depositPct;
  final int? depositHalalas;
  final int? balanceHalalas;

  /// The linked animal's deposit and visit credit, already paid toward [totalHalalas] (animals.md §4.4).
  final int prepaidHalalas;
  final DateTime? balanceOpensAt;
  final DateTime? balanceDueAt;

  /// `online` or `cod`; null until chosen.
  final String? balanceMethod;

  /// `[deposit, balance]`, or `[full]` once paid in full.
  final List<OccasionPaymentPart> payments;

  /// The methods for the next payable part (`mada`, `card`, plus `cod` for the balance). Clients filter nothing.
  final List<String> paymentMethods;
  final List<OccasionRefund> refunds;

  /// What a cancel would refund now; null when cancel is not allowed.
  final int? refundOnCancelHalalas;
  final List<OccasionAction> allowedActions;

  /// Set from the first payment: «تتبّع الطلب» opens this order.
  final String? orderId;
  final String? orderNumber;

  /// `customer`, `admin` or `system`.
  final String? cancelledBy;
  final String? cancelReason;
  final List<OccasionTimelineEvent> timeline;
  final DateTime createdAt;

  bool can(OccasionAction a) => allowedActions.contains(a);
  OccasionPaymentPart? part(OccasionPaymentPartKind k) => payments.where((p) => p.part == k).firstOrNull;

  /// An attempt is open (`initiated`): no new one until it ends.
  bool get payPending => payments.any((p) => p.status == OccasionPartStatus.pending);

  /// The part with an open attempt (`pending`), if any.
  OccasionPaymentPart? get pendingPart => payments.where((p) => p.status == OccasionPartStatus.pending).firstOrNull;
}

/// A row of `GET /v1/customer/occasions` (§5.1).
@immutable
class OccasionSummary {
  const OccasionSummary({
    required this.id,
    required this.number,
    required this.status,
    required this.type,
    required this.summary,
    required this.eventDate,
    required this.totalHalalas,
    required this.createdAt,
    this.quoteExpiresAt,
    this.nextAction,
    this.hasCooking = false,
  });

  factory OccasionSummary.fromJson(Json j) => OccasionSummary(
    id: j['id'] as String,
    number: j['number'] as String,
    status: OccasionStatus.from(j['status'] as String?),
    type: OccasionType.fromJson((j['type'] as Map).cast()),
    summary: _text(j['summary']),
    eventDate: j['eventDate'] as String,
    totalHalalas: _int(j['totalHalalas'])!,
    quoteExpiresAt: _time(j['quoteExpiresAt']),
    nextAction: OccasionAction.from(j['nextAction'] as String?),
    hasCooking: j['hasCooking'] as bool? ?? false,
    createdAt: _time(j['createdAt'])!,
  );

  final String id;
  final String number;
  final OccasionStatus status;
  final OccasionType type;
  final LocalizedText summary;
  final String eventDate;

  /// The quote, or the estimate while `needs_quote`.
  final int totalHalalas;
  final DateTime? quoteExpiresAt;

  /// The first of `allowedActions`, or null.
  final OccasionAction? nextAction;

  /// Any line has a cook dish: the request takes no animal of the customer's.
  final bool hasCooking;
  final DateTime createdAt;
}

/// A page of the list; `nextCursor` is null on the last one.
typedef OccasionPage = ({List<OccasionSummary> items, String? nextCursor});

OccasionPage occasionPageFromJson(Json j) => (
  items: [for (final i in _list(j['items'])) OccasionSummary.fromJson(i)],
  nextCursor: j['nextCursor'] as String?,
);

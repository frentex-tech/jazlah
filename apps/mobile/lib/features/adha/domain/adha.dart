/// The Eid al-Adha season «موسم الأضاحي» (ADH, docs/contracts/v11-part3/adha.md). Days are Riyadh `yyyy-MM-dd`,
/// times Riyadh `HH:mm`, instants UTC; capacity counts carcasses per vendor. The mocks parse the contract JSON
/// (fromJson); ApiAdhaRepository maps the generated client.
library;

import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/product/domain/product.dart';

/// The Adha error codes (contract §4).
abstract final class AdhaError {
  static const slotRequired = 'ADHA_SLOT_REQUIRED';
  static const cutNotAllowed = 'ADHA_CUT_NOT_ALLOWED';
  static const cookingNotAllowed = 'ADHA_COOKING_NOT_ALLOWED';
  static const cancelWindowClosed = 'ADHA_CANCEL_WINDOW_CLOSED';
}

/// `phase` (§2.3): Adha products are bought only in [early] or [direct], with the same rules and prices.
enum AdhaPhase { early, direct, closed }

/// An unknown phase sells nothing.
AdhaPhase adhaPhaseFrom(Object? value) => switch (value) {
  'early' => AdhaPhase.early,
  'direct' => AdhaPhase.direct,
  _ => AdhaPhase.closed,
};

/// Which §2.3 text the season shows.
enum AdhaPhaseText {
  /// «الحجز المبكر متاح»
  openEarly,

  /// «الحجز متاح»
  openDirect,

  /// «يبدأ الحجز {bookingOpensAt}»
  opensAt,

  /// «انتهى الحجز»
  ended,

  /// «الحجز مغلق» (flag off or season inactive)
  closed,
}

/// Riyadh (UTC+3, no DST) calendar day of [instant], `yyyy-MM-dd`.
String riyadhDay(DateTime instant) => instant.toUtc().add(const Duration(hours: 3)).toIso8601String().substring(0, 10);

/// §2.3, in order: inactive, before opening, early, until the end of [lastBookingDate] (Riyadh), then closed.
AdhaPhase adhaPhaseAt({
  required DateTime now,
  required DateTime bookingOpensAt,
  required DateTime? earlyBookingEndsAt,
  required String lastBookingDate,
  bool active = true,
}) {
  if (!active || now.isBefore(bookingOpensAt)) return AdhaPhase.closed;
  if (earlyBookingEndsAt != null && now.isBefore(earlyBookingEndsAt)) return AdhaPhase.early;
  return riyadhDay(now).compareTo(lastBookingDate) <= 0 ? AdhaPhase.direct : AdhaPhase.closed;
}

LocalizedText _text(Object? j) {
  final m = j! as Map<String, dynamic>;
  return LocalizedText(m['ar'] as String, m['en'] as String);
}

/// `methods` (§2.1): the product fulfilment enum.
Fulfilment adhaMethodsFrom(Object? v) => switch (v) {
  'delivery' => Fulfilment.delivery,
  'pickup' => Fulfilment.pickup,
  _ => Fulfilment.both,
};

List<Map<String, dynamic>> _list(Object? v) => [
  for (final e in (v as List<dynamic>?) ?? const []) e as Map<String, dynamic>,
];

/// One season day of `GET /v1/public/adha-season` (§3.1): no capacity there.
class AdhaSeasonDay {
  const AdhaSeasonDay({
    required this.date,
    required this.label,
    required this.hijriDay,
    required this.methods,
    required this.cookingAllowed,
    required this.slots,
  });

  factory AdhaSeasonDay.fromJson(Map<String, dynamic> j) => AdhaSeasonDay(
    date: j['date'] as String,
    label: _text(j['label']),
    hijriDay: j['hijriDay'] as int,
    methods: adhaMethodsFrom(j['methods']),
    cookingAllowed: j['cookingAllowed'] as bool,
    slots: [for (final s in _list(j['slots'])) TimeWindow(s['start'] as String, s['end'] as String)],
  );

  final String date;
  final LocalizedText label;
  final int hijriDay;
  final Fulfilment methods;
  final bool cookingAllowed;
  final List<TimeWindow> slots;
}

/// `GET /v1/public/adha-season` (§3.1). The API answers NOT_FOUND while it is inactive, so an [AdhaSeason] is active.
class AdhaSeason {
  const AdhaSeason({
    required this.hijriYear,
    required this.phase,
    required this.bookingOpensAt,
    required this.lastBookingDate,
    required this.eidDate,
    required this.cancelUntilHoursBefore,
    required this.days,
    this.earlyBookingEndsAt,
  });

  factory AdhaSeason.fromJson(Map<String, dynamic> j) => AdhaSeason(
    hijriYear: j['hijriYear'] as int,
    phase: adhaPhaseFrom(j['phase']),
    bookingOpensAt: DateTime.parse(j['bookingOpensAt'] as String).toUtc(),
    earlyBookingEndsAt: switch (j['earlyBookingEndsAt']) {
      final String s => DateTime.parse(s).toUtc(),
      _ => null,
    },
    lastBookingDate: j['lastBookingDate'] as String,
    eidDate: j['eidDate'] as String,
    cancelUntilHoursBefore: j['cancelUntilHoursBefore'] as int,
    days: [for (final d in _list(j['days'])) AdhaSeasonDay.fromJson(d)],
  );

  final int hijriYear;
  final AdhaPhase phase;
  final DateTime bookingOpensAt;

  /// Null: no early phase.
  final DateTime? earlyBookingEndsAt;
  final String lastBookingDate;
  final String eidDate;
  final int cancelUntilHoursBefore;
  final List<AdhaSeasonDay> days;

  bool get isOpen => phase != AdhaPhase.closed;

  /// Which §2.3 text to show: the server's [phase], and for `closed` whether booking has not opened yet or ended.
  AdhaPhaseText phaseText(DateTime now) => switch (phase) {
    AdhaPhase.early => AdhaPhaseText.openEarly,
    AdhaPhase.direct => AdhaPhaseText.openDirect,
    AdhaPhase.closed when now.isBefore(bookingOpensAt) => AdhaPhaseText.opensAt,
    AdhaPhase.closed when riyadhDay(now).compareTo(lastBookingDate) > 0 => AdhaPhaseText.ended,
    AdhaPhase.closed => AdhaPhaseText.closed,
  };
}

/// A slot of a vendor's day (§3.2), with this vendor's [remaining] carcasses.
class AdhaSlot {
  const AdhaSlot({
    required this.id,
    required this.start,
    required this.end,
    required this.capacity,
    required this.remaining,
    required this.isAvailable,
  });

  factory AdhaSlot.fromJson(Map<String, dynamic> j) => AdhaSlot(
    id: j['id'] as String,
    start: j['start'] as String,
    end: j['end'] as String,
    capacity: j['capacity'] as int,
    remaining: j['remaining'] as int,
    isAvailable: j['isAvailable'] as bool,
  );

  final String id;
  final String start;
  final String end;
  final int capacity;
  final int remaining;
  final bool isAvailable;

  TimeWindow get window => TimeWindow(start, end);
}

/// A cutting style on a day (§3.2): [available] when the day allows it, else the API's [unavailableReason].
class AdhaCut {
  const AdhaCut({required this.cutId, required this.name, required this.available, this.unavailableReason});

  factory AdhaCut.fromJson(Map<String, dynamic> j) => AdhaCut(
    cutId: j['cutId'] as String,
    name: _text(j['name']),
    available: j['available'] as bool,
    unavailableReason: j['unavailableReason'] == null ? null : _text(j['unavailableReason']),
  );

  final String cutId;
  final LocalizedText name;
  final bool available;
  final LocalizedText? unavailableReason;
}

/// One day of the product page's day picker (§3.2).
class AdhaDay {
  const AdhaDay({
    required this.date,
    required this.label,
    required this.hijriDay,
    required this.methods,
    required this.cookingAllowed,
    required this.capacity,
    required this.remaining,
    required this.isAvailable,
    required this.slots,
    required this.cuts,
  });

  factory AdhaDay.fromJson(Map<String, dynamic> j) => AdhaDay(
    date: j['date'] as String,
    label: _text(j['label']),
    hijriDay: j['hijriDay'] as int,
    methods: adhaMethodsFrom(j['methods']),
    cookingAllowed: j['cookingAllowed'] as bool,
    capacity: j['capacity'] as int,
    remaining: j['remaining'] as int,
    isAvailable: j['isAvailable'] as bool,
    slots: [for (final s in _list(j['slots'])) AdhaSlot.fromJson(s)],
    cuts: [for (final c in _list(j['cuts'])) AdhaCut.fromJson(c)],
  );

  final String date;
  final LocalizedText label;
  final int hijriDay;
  final Fulfilment methods;
  final bool cookingAllowed;
  final int capacity;
  final int remaining;
  final bool isAvailable;
  final List<AdhaSlot> slots;
  final List<AdhaCut> cuts;

  /// The calendar date to show (UTC midnight, no device zone).
  DateTime get day => calendarDate(date);
}

/// `GET /v1/public/adha-season/days?vendorId&productId` (§3.2).
class AdhaVendorDays {
  const AdhaVendorDays({required this.vendorId, required this.phase, required this.days});

  factory AdhaVendorDays.fromJson(Map<String, dynamic> j) => AdhaVendorDays(
    vendorId: j['vendorId'] as String,
    phase: adhaPhaseFrom(j['phase']),
    days: [for (final d in _list(j['days'])) AdhaDay.fromJson(d)],
  );

  final String vendorId;
  final AdhaPhase phase;
  final List<AdhaDay> days;
}

/// The order's `adha` field (§4.6); null on other orders. Show «يمكنك الإلغاء حتى {cancelUntil}».
class AdhaOrderInfo {
  const AdhaOrderInfo({
    required this.slotId,
    required this.slotStart,
    required this.slotEnd,
    required this.cancelUntil,
  });

  factory AdhaOrderInfo.fromJson(Map<String, dynamic> j) => AdhaOrderInfo(
    slotId: j['slotId'] as String,
    slotStart: j['slotStart'] as String,
    slotEnd: j['slotEnd'] as String,
    cancelUntil: DateTime.parse(j['cancelUntil'] as String).toUtc(),
  );

  final String slotId;
  final String slotStart;
  final String slotEnd;
  final DateTime cancelUntil;
}

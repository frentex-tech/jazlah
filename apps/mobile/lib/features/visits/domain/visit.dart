/// Farm visits as the app shows them (docs/contracts/v11-part5/visits.md). Money is integer halalas; a day is a
/// Riyadh `yyyy-MM-dd`, a time of day a Riyadh `HH:mm`.
library;

import 'package:flutter/foundation.dart';

import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/animals/domain/animal.dart' show AnimalStatus;
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';

/// `VisitFarmDto` (§3.2).
@immutable
class VisitFarm {
  const VisitFarm({required this.point, required this.directionsUrl, this.address, this.instructions, this.phone});

  final GeoPoint point;
  final String? address;

  /// «تعليمات الوصول»; null when the vendor gave none.
  final LocalizedText? instructions;

  /// Given to the booking's customer while `pending_payment`, `booked` or `checked_in` only.
  final String? phone;

  /// The Google Maps universal link the API builds from the coordinates (D7).
  final String directionsUrl;
}

/// `VisitVendorDto` (§3.3): a vendor offering visits now.
@immutable
class VisitVendor {
  const VisitVendor({
    required this.id,
    required this.name,
    required this.isPlatform,
    required this.visitFeeHalalas,
    required this.feeCreditAvailable,
    this.logoUrl,
    this.coverImageUrl,
    this.ratingAverage,
    this.ratingCount = 0,
    this.city,
    this.farm,
  });

  final String id;
  final LocalizedText name;
  final String? logoUrl;

  /// The farm photo; the card falls back to [logoUrl].
  final String? coverImageUrl;
  final double? ratingAverage;
  final int ratingCount;
  final String? city;
  final bool isPlatform;

  /// 0: a free visit with no payment step.
  final int visitFeeHalalas;
  final bool feeCreditAvailable;
  final VisitFarm? farm;
}

/// A slot of a day (§3.1).
@immutable
class VisitSlot {
  const VisitSlot({
    required this.start,
    required this.end,
    required this.capacity,
    required this.remaining,
    required this.available,
  });

  final String start;
  final String end;
  final int capacity;
  final int remaining;
  final bool available;

  /// Room for [visitors] more (SLOT_FULL otherwise).
  bool fits(int visitors) => available && remaining >= visitors;
}

/// `VisitSlotDayDto` (§3.1).
@immutable
class VisitSlotDay {
  const VisitSlotDay({required this.date, required this.closed, required this.slots});

  final String date;
  final bool closed;
  final List<VisitSlot> slots;

  bool get open => !closed && slots.any((s) => s.available);

  /// Slots, all taken: the «اليوم مكتمل» state. A day without slots reads as closed.
  bool get full => !closed && slots.isNotEmpty && !slots.any((s) => s.available);
}

/// `GET /v1/public/vendors/:id/visit-slots` (§5.1).
@immutable
class VisitSlots {
  const VisitSlots({
    required this.vendorId,
    required this.visitFeeHalalas,
    required this.feeCreditAvailable,
    required this.maxVisitorsPerBooking,
    required this.days,
  });

  final String vendorId;
  final int visitFeeHalalas;
  final bool feeCreditAvailable;
  final int maxVisitorsPerBooking;
  final List<VisitSlotDay> days;
}

/// The booking status machine (§2). [unknown] is a value this build does not know.
enum VisitStatus { pendingPayment, booked, checkedIn, completed, cancelled, noShow, expired, unknown }

VisitStatus visitStatusOf(String s) => switch (s) {
  'pending_payment' => VisitStatus.pendingPayment,
  'booked' => VisitStatus.booked,
  'checked_in' => VisitStatus.checkedIn,
  'completed' => VisitStatus.completed,
  'cancelled' => VisitStatus.cancelled,
  'no_show' => VisitStatus.noShow,
  'expired' => VisitStatus.expired,
  _ => VisitStatus.unknown,
};

/// The customer's `allowedActions` (§2).
enum VisitAction { pay, cancel }

/// `VisitBookingResponseDto`, the customer view (§3.4).
@immutable
class VisitBooking {
  const VisitBooking({
    required this.id,
    required this.number,
    required this.status,
    required this.vendorId,
    required this.vendorName,
    required this.isPlatform,
    required this.date,
    required this.start,
    required this.end,
    required this.startsAt,
    required this.visitors,
    required this.feeHalalas,
    required this.feeCreditAvailable,
    required this.feeCreditHalalas,
    required this.createdAt,
    this.allowedActions = const {},
    this.animals = const [],
    this.vendorLogoUrl,
    this.farm,
    this.paidWith,
    this.feePaidAt,
    this.payment,
    this.paymentExpiresAt,
    this.freeCancelUntil,
    this.cancelledBy,
    this.cancelReason,
    this.refundHalalas,
    this.refundStatus,
  });

  final String id;

  /// «VS-4821».
  final String number;
  final VisitStatus status;
  final String vendorId;
  final LocalizedText vendorName;
  final String? vendorLogoUrl;
  final bool isPlatform;

  /// The vendor's farm now; null if it was removed later.
  final VisitFarm? farm;
  final String date;
  final String start;
  final String end;
  final DateTime startsAt;
  final int visitors;
  final int feeHalalas;
  final bool feeCreditAvailable;
  final int feeCreditHalalas;

  /// `mada`, `card` or `wallet` once paid.
  final String? paidWith;
  final DateTime? feePaidAt;

  /// The latest online attempt's hosted page; null when free, paid from the wallet or with nothing to open.
  final PaymentAction? payment;
  final DateTime? paymentExpiresAt;
  final DateTime? freeCancelUntil;

  /// `customer` or `vendor`.
  final String? cancelledBy;
  final String? cancelReason;
  final int? refundHalalas;

  /// `pending` or `refunded`; null when nothing is owed.
  final String? refundStatus;
  final DateTime createdAt;
  final Set<VisitAction> allowedActions;

  /// Registered from this visit, oldest first, cancelled ones included (animals.md §4.5); only on the detail.
  final List<VisitAnimal> animals;

  bool can(VisitAction a) => allowedActions.contains(a);
}

/// A visit's animal: enough to list it; its page reads the rest.
typedef VisitAnimal = ({String id, String number, AnimalStatus status, String tagNumber, int agreedPriceHalalas});

/// What `POST /customer/visits` and `…/pay` answer: the booking, and the hosted page to open (card or mada).
typedef VisitPayResult = ({VisitBooking booking, PaymentAction? next});

/// The two lists of «زياراتي» (`?when=`).
enum VisitsWhen { upcoming, past }

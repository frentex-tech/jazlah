/// Checkout step 1 in the shapes of SCH-API-1 / SCH-API-2 (sprint-3.md). Dates and times are Asia/Riyadh values
/// as the server sends them (`yyyy-MM-dd`, `HH:mm`) and are never converted with the device time zone.
library;

import 'package:flutter/foundation.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';

abstract final class FulfilmentError {
  static const notSupported = 'FULFILMENT_NOT_SUPPORTED';
  static const addressNotCovered = 'ADDRESS_NOT_COVERED';
  static const dayFull = 'DAY_FULL';
  static const orderingPaused = 'ORDERING_PAUSED';

  /// A day that cannot be chosen for another reason than full; `details.reason` is one of [DayReason].
  static const dayNotAvailable = 'DAY_NOT_AVAILABLE';
}

/// Why a day cannot be chosen (`reason` of each day).
abstract final class DayReason {
  static const pastCutoff = 'PAST_CUTOFF';
  static const closed = 'CLOSED';
  static const full = 'FULL';
  static const outsideHorizon = 'OUTSIDE_HORIZON';
  static const vendorClosed = 'VENDOR_CLOSED';

  /// Adha carts only (adha.md §4.3); [notSeasonDay] only in a DAY_NOT_AVAILABLE refusal.
  static const cutNotAllowed = 'CUT_NOT_ALLOWED';
  static const cookingNotAllowed = 'COOKING_NOT_ALLOWED';
  static const notSeasonDay = 'NOT_SEASON_DAY';
}

/// Delivery window or pickup slot, Riyadh `HH:mm`.
@immutable
class TimeWindow {
  const TimeWindow(this.start, this.end);

  final String start;
  final String end;
}

/// One day of `GET /v1/customer/checkout/days`.
@immutable
class CheckoutDay {
  const CheckoutDay({
    required this.date,
    required this.available,
    this.window,
    this.reason,
    this.label,
    this.hijriDay,
    this.slots = const [],
  });

  /// Riyadh `yyyy-MM-dd`.
  final String date;
  final bool available;

  /// One of [DayReason] when not [available].
  final String? reason;

  /// The day's delivery window or pickup hours; may be missing on a day that cannot be chosen.
  final TimeWindow? window;

  /// A season day of an Adha cart (adha.md §4.3): its name, its Dhu al-Hijjah day and its slots; null and empty for
  /// ordinary days.
  final LocalizedText? label;
  final int? hijriDay;
  final List<AdhaSlot> slots;

  /// The calendar date to show, at UTC midnight so no device zone can move it to another day.
  DateTime get day => calendarDate(date);
}

/// A Riyadh `yyyy-MM-dd` as a date to show, at UTC midnight so no device zone can move it to another day.
DateTime calendarDate(String date) {
  final [y, m, d] = [for (final p in date.split('-')) int.parse(p)];
  return DateTime.utc(y, m, d);
}

/// `ops.paused` of the public client settings: when paused, checkout is blocked with the admin's message.
@immutable
class OrderingPause {
  const OrderingPause({this.isPaused = false, this.messageAr = '', this.messageEn = ''});

  final bool isPaused;
  final String messageAr;
  final String messageEn;

  String message(String language) => language == 'en' ? messageEn : messageAr;
}

/// The refusal for a day that cannot be chosen (or is not offered at all): DAY_FULL, an Adha cut or cooking code,
/// else DAY_NOT_AVAILABLE with its reason, as the mocks answer it. Not offered to an [adha] cart: NOT_SEASON_DAY.
Exception dayRefusal(CheckoutDay? day, {bool adha = false}) => switch (day?.reason) {
  DayReason.full => const ApiError(code: FulfilmentError.dayFull),
  DayReason.cutNotAllowed => ApiError(code: AdhaError.cutNotAllowed, details: {'date': day!.date}),
  DayReason.cookingNotAllowed => ApiError(code: AdhaError.cookingNotAllowed, details: {'date': day!.date}),
  final reason => ApiError(
    code: FulfilmentError.dayNotAvailable,
    details: {'reason': reason ?? (adha ? DayReason.notSeasonDay : DayReason.outsideHorizon)},
  ),
};

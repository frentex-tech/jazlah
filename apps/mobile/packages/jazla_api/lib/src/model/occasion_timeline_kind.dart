//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What happened.
enum OccasionTimelineKind {
          /// What happened.
      @JsonValue(r'created')
      created(r'created'),
          /// What happened.
      @JsonValue(r'quoted')
      quoted(r'quoted'),
          /// What happened.
      @JsonValue(r'change_requested')
      changeRequested(r'change_requested'),
          /// What happened.
      @JsonValue(r'accepted')
      accepted(r'accepted'),
          /// What happened.
      @JsonValue(r'expired')
      expired(r'expired'),
          /// What happened.
      @JsonValue(r'deposit_paid')
      depositPaid(r'deposit_paid'),
          /// What happened.
      @JsonValue(r'balance_paid')
      balancePaid(r'balance_paid'),
          /// What happened.
      @JsonValue(r'paid_full')
      paidFull(r'paid_full'),
          /// What happened.
      @JsonValue(r'balance_cod')
      balanceCod(r'balance_cod'),
          /// What happened.
      @JsonValue(r'balance_overdue')
      balanceOverdue(r'balance_overdue'),
          /// What happened.
      @JsonValue(r'fulfilled')
      fulfilled(r'fulfilled'),
          /// What happened.
      @JsonValue(r'cancelled')
      cancelled(r'cancelled'),
          /// What happened.
      @JsonValue(r'rejected')
      rejected(r'rejected'),
          /// What happened.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionTimelineKind(this.value);

  final String value;

  @override
  String toString() => value;
}

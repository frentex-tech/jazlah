//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What the customer can do now.
enum VisitBookingCustomerAction {
          /// What the customer can do now.
      @JsonValue(r'pay')
      pay(r'pay'),
          /// What the customer can do now.
      @JsonValue(r'cancel')
      cancel(r'cancel'),
          /// What the customer can do now.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const VisitBookingCustomerAction(this.value);

  final String value;

  @override
  String toString() => value;
}

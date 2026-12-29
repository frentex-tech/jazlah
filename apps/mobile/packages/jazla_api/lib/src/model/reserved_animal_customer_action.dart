//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What the customer can do now, in display order, computed on the server: show only these.
enum ReservedAnimalCustomerAction {
          /// What the customer can do now, in display order, computed on the server: show only these.
      @JsonValue(r'pay_deposit')
      payDeposit(r'pay_deposit'),
          /// What the customer can do now, in display order, computed on the server: show only these.
      @JsonValue(r'schedule')
      schedule(r'schedule'),
          /// What the customer can do now, in display order, computed on the server: show only these.
      @JsonValue(r'link_occasion')
      linkOccasion(r'link_occasion'),
          /// What the customer can do now, in display order, computed on the server: show only these.
      @JsonValue(r'cancel')
      cancel(r'cancel'),
          /// What the customer can do now, in display order, computed on the server: show only these.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ReservedAnimalCustomerAction(this.value);

  final String value;

  @override
  String toString() => value;
}

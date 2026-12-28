//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';


enum ReservedAnimalStatus {
      @JsonValue(r'reserved')
      reserved(r'reserved'),
      @JsonValue(r'deposit_paid')
      depositPaid(r'deposit_paid'),
      @JsonValue(r'scheduled')
      scheduled(r'scheduled'),
      @JsonValue(r'linked_occasion')
      linkedOccasion(r'linked_occasion'),
      @JsonValue(r'slaughtered')
      slaughtered(r'slaughtered'),
      @JsonValue(r'cancelled')
      cancelled(r'cancelled'),
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ReservedAnimalStatus(this.value);

  final String value;

  @override
  String toString() => value;
}

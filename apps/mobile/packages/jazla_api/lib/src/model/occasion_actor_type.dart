//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Who cancelled it: `customer`, `admin` (a rejection) or `system`; null unless cancelled.
enum OccasionActorType {
          /// Who cancelled it: `customer`, `admin` (a rejection) or `system`; null unless cancelled.
      @JsonValue(r'customer')
      customer(r'customer'),
          /// Who cancelled it: `customer`, `admin` (a rejection) or `system`; null unless cancelled.
      @JsonValue(r'admin')
      admin(r'admin'),
          /// Who cancelled it: `customer`, `admin` (a rejection) or `system`; null unless cancelled.
      @JsonValue(r'system')
      system(r'system'),
          /// Who cancelled it: `customer`, `admin` (a rejection) or `system`; null unless cancelled.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionActorType(this.value);

  final String value;

  @override
  String toString() => value;
}

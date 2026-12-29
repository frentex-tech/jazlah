//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What the vendor can do now: `cancel` while `reserved` or `deposit_paid`, else empty.
enum ReservedAnimalVendorAction {
          /// What the vendor can do now: `cancel` while `reserved` or `deposit_paid`, else empty.
      @JsonValue(r'cancel')
      cancel(r'cancel'),
          /// What the vendor can do now: `cancel` while `reserved` or `deposit_paid`, else empty.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ReservedAnimalVendorAction(this.value);

  final String value;

  @override
  String toString() => value;
}

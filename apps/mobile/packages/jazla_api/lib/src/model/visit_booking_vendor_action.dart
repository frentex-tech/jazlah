//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What the vendor can do now; always empty in the admin view.
enum VisitBookingVendorAction {
          /// What the vendor can do now; always empty in the admin view.
      @JsonValue(r'check_in')
      checkIn(r'check_in'),
          /// What the vendor can do now; always empty in the admin view.
      @JsonValue(r'no_show')
      noShow(r'no_show'),
          /// What the vendor can do now; always empty in the admin view.
      @JsonValue(r'cancel')
      cancel(r'cancel'),
          /// What the vendor can do now; always empty in the admin view.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const VisitBookingVendorAction(this.value);

  final String value;

  @override
  String toString() => value;
}

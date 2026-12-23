//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `available`, `full` (no carcasses left: «مكتمل») or `closed` («مغلق»).
enum OccasionDayStatus {
          /// `available`, `full` (no carcasses left: «مكتمل») or `closed` («مغلق»).
      @JsonValue(r'available')
      available(r'available'),
          /// `available`, `full` (no carcasses left: «مكتمل») or `closed` («مغلق»).
      @JsonValue(r'full')
      full(r'full'),
          /// `available`, `full` (no carcasses left: «مكتمل») or `closed` («مغلق»).
      @JsonValue(r'closed')
      closed(r'closed'),
          /// `available`, `full` (no carcasses left: «مكتمل») or `closed` («مغلق»).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionDayStatus(this.value);

  final String value;

  @override
  String toString() => value;
}

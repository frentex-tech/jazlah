//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why, one of the sheet’s four rows (§3.3).
enum FeedReportReason {
          /// Why, one of the sheet’s four rows (§3.3).
      @JsonValue(r'offensive_content')
      offensiveContent(r'offensive_content'),
          /// Why, one of the sheet’s four rows (§3.3).
      @JsonValue(r'fraud')
      fraud(r'fraud'),
          /// Why, one of the sheet’s four rows (§3.3).
      @JsonValue(r'harassment')
      harassment(r'harassment'),
          /// Why, one of the sheet’s four rows (§3.3).
      @JsonValue(r'other')
      other(r'other'),
          /// Why, one of the sheet’s four rows (§3.3).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedReportReason(this.value);

  final String value;

  @override
  String toString() => value;
}

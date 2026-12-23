//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).
enum OccasionBreakdownKind {
          /// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).
      @JsonValue(r'line')
      line(r'line'),
          /// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).
      @JsonValue(r'cook')
      cook(r'cook'),
          /// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).
      @JsonValue(r'services')
      services(r'services'),
          /// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).
      @JsonValue(r'delivery')
      delivery(r'delivery'),
          /// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).
      @JsonValue(r'vat')
      vat(r'vat'),
          /// `line` (one per line), `cook` (one per line with a dish), `services`, `delivery`, `vat` (informational: included, never added).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionBreakdownKind(this.value);

  final String value;

  @override
  String toString() => value;
}

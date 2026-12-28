//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The packaging, sent back as `packaging`.
enum ProductPackaging {
          /// The packaging, sent back as `packaging`.
      @JsonValue(r'trays')
      trays(r'trays'),
          /// The packaging, sent back as `packaging`.
      @JsonValue(r'bags')
      bags(r'bags'),
          /// The packaging, sent back as `packaging`.
      @JsonValue(r'vacuum')
      vacuum(r'vacuum'),
          /// The packaging, sent back as `packaging`.
      @JsonValue(r'none')
      none(r'none'),
          /// The packaging, sent back as `packaging`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ProductPackaging(this.value);

  final String value;

  @override
  String toString() => value;
}

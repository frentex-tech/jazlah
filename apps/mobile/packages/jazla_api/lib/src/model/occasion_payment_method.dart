//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// How it was paid, or `cod`; null until then.
enum OccasionPaymentMethod {
          /// How it was paid, or `cod`; null until then.
      @JsonValue(r'mada')
      mada(r'mada'),
          /// How it was paid, or `cod`; null until then.
      @JsonValue(r'card')
      card(r'card'),
          /// How it was paid, or `cod`; null until then.
      @JsonValue(r'cod')
      cod(r'cod'),
          /// How it was paid, or `cod`; null until then.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionPaymentMethod(this.value);

  final String value;

  @override
  String toString() => value;
}

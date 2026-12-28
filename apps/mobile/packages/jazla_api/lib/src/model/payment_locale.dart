//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Payment page language. Defaults to Arabic.
enum PaymentLocale {
          /// Payment page language. Defaults to Arabic.
      @JsonValue(r'ar')
      ar(r'ar'),
          /// Payment page language. Defaults to Arabic.
      @JsonValue(r'en')
      en(r'en'),
          /// Payment page language. Defaults to Arabic.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const PaymentLocale(this.value);

  final String value;

  @override
  String toString() => value;
}

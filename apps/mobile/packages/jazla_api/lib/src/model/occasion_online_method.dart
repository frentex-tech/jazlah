//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// How it is paid online.
enum OccasionOnlineMethod {
          /// How it is paid online.
      @JsonValue(r'mada')
      mada(r'mada'),
          /// How it is paid online.
      @JsonValue(r'card')
      card(r'card'),
          /// How it is paid online.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionOnlineMethod(this.value);

  final String value;

  @override
  String toString() => value;
}

//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// How the balance is paid: `online` or `cod` (cash); null until chosen.
enum OccasionBalanceMethod {
          /// How the balance is paid: `online` or `cod` (cash); null until chosen.
      @JsonValue(r'online')
      online(r'online'),
          /// How the balance is paid: `online` or `cod` (cash); null until chosen.
      @JsonValue(r'cod')
      cod(r'cod'),
          /// How the balance is paid: `online` or `cod` (cash); null until chosen.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionBalanceMethod(this.value);

  final String value;

  @override
  String toString() => value;
}

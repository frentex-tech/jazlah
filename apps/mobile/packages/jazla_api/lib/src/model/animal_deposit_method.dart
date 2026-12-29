//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// How the deposit was paid; null before it is paid. A wallet deposit has no payment record.
enum AnimalDepositMethod {
          /// How the deposit was paid; null before it is paid. A wallet deposit has no payment record.
      @JsonValue(r'mada')
      mada(r'mada'),
          /// How the deposit was paid; null before it is paid. A wallet deposit has no payment record.
      @JsonValue(r'card')
      card(r'card'),
          /// How the deposit was paid; null before it is paid. A wallet deposit has no payment record.
      @JsonValue(r'wallet')
      wallet(r'wallet'),
          /// How the deposit was paid; null before it is paid. A wallet deposit has no payment record.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const AnimalDepositMethod(this.value);

  final String value;

  @override
  String toString() => value;
}

//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `original`: back to the card; `wallet`: to the Jazlah wallet.
enum OccasionRefundDestination {
          /// `original`: back to the card; `wallet`: to the Jazlah wallet.
      @JsonValue(r'original')
      original(r'original'),
          /// `original`: back to the card; `wallet`: to the Jazlah wallet.
      @JsonValue(r'wallet')
      wallet(r'wallet'),
          /// `original`: back to the card; `wallet`: to the Jazlah wallet.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionRefundDestination(this.value);

  final String value;

  @override
  String toString() => value;
}

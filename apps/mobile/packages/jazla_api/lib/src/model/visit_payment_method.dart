//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Required when the vendor’s fee is above 0 (VALIDATION_FAILED on `method`), ignored when free. `wallet` takes the whole fee (while the `wallet` flag is on); `applepay` is PAYMENT_METHOD_NOT_AVAILABLE until it ships.
enum VisitPaymentMethod {
          /// Required when the vendor’s fee is above 0 (VALIDATION_FAILED on `method`), ignored when free. `wallet` takes the whole fee (while the `wallet` flag is on); `applepay` is PAYMENT_METHOD_NOT_AVAILABLE until it ships.
      @JsonValue(r'mada')
      mada(r'mada'),
          /// Required when the vendor’s fee is above 0 (VALIDATION_FAILED on `method`), ignored when free. `wallet` takes the whole fee (while the `wallet` flag is on); `applepay` is PAYMENT_METHOD_NOT_AVAILABLE until it ships.
      @JsonValue(r'card')
      card(r'card'),
          /// Required when the vendor’s fee is above 0 (VALIDATION_FAILED on `method`), ignored when free. `wallet` takes the whole fee (while the `wallet` flag is on); `applepay` is PAYMENT_METHOD_NOT_AVAILABLE until it ships.
      @JsonValue(r'wallet')
      wallet(r'wallet'),
          /// Required when the vendor’s fee is above 0 (VALIDATION_FAILED on `method`), ignored when free. `wallet` takes the whole fee (while the `wallet` flag is on); `applepay` is PAYMENT_METHOD_NOT_AVAILABLE until it ships.
      @JsonValue(r'applepay')
      applepay(r'applepay'),
          /// Required when the vendor’s fee is above 0 (VALIDATION_FAILED on `method`), ignored when free. `wallet` takes the whole fee (while the `wallet` flag is on); `applepay` is PAYMENT_METHOD_NOT_AVAILABLE until it ships.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const VisitPaymentMethod(this.value);

  final String value;

  @override
  String toString() => value;
}

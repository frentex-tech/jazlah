//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cancel_order_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CancelOrderDto {
  /// Returns a new [CancelOrderDto] instance.
  CancelOrderDto({

    required  this.reason,

    required  this.refundTo,
  });

      /// Why, 3 to 500 characters; trimmed. Kept on the order and shown to the store.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;



      /// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
  @JsonKey(
    
    name: r'refundTo',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CancelOrderDtoRefundToEnum.unknownDefaultOpenApi,
  )


  final CancelOrderDtoRefundToEnum refundTo;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CancelOrderDto &&
      other.reason == reason &&
      other.refundTo == refundTo;

    @override
    int get hashCode =>
        reason.hashCode +
        refundTo.hashCode;

  factory CancelOrderDto.fromJson(Map<String, dynamic> json) => _$CancelOrderDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CancelOrderDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
enum CancelOrderDtoRefundToEnum {
    /// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
@JsonValue(r'card')
card(r'card'),
    /// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CancelOrderDtoRefundToEnum(this.value);

final String value;

@override
String toString() => value;
}



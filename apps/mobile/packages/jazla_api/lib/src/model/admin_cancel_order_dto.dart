//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_cancel_order_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminCancelOrderDto {
  /// Returns a new [AdminCancelOrderDto] instance.
  AdminCancelOrderDto({

    required  this.reason,

    required  this.refundTo,

     this.refundHalalas,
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
  unknownEnumValue: AdminCancelOrderDtoRefundToEnum.unknownDefaultOpenApi,
  )


  final AdminCancelOrderDtoRefundToEnum refundTo;



      /// How much to refund, in halalas, 0 to what was paid; left out: everything paid. More than paid: REFUND_EXCEEDS_PAID.
          // minimum: 0
          // maximum: 100000000
  @JsonKey(
    
    name: r'refundHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? refundHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminCancelOrderDto &&
      other.reason == reason &&
      other.refundTo == refundTo &&
      other.refundHalalas == refundHalalas;

    @override
    int get hashCode =>
        reason.hashCode +
        refundTo.hashCode +
        refundHalalas.hashCode;

  factory AdminCancelOrderDto.fromJson(Map<String, dynamic> json) => _$AdminCancelOrderDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminCancelOrderDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
enum AdminCancelOrderDtoRefundToEnum {
    /// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
@JsonValue(r'card')
card(r'card'),
    /// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// Where the money goes: `card` (back to the card that paid; cash on delivery and wallet payments go to the wallet) or `wallet`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminCancelOrderDtoRefundToEnum(this.value);

final String value;

@override
String toString() => value;
}



//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_refund_returned_order_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminRefundReturnedOrderDto {
  /// Returns a new [AdminRefundReturnedOrderDto] instance.
  AdminRefundReturnedOrderDto({

    required  this.reason,

    required  this.refundTo,

     this.refundHalalas,
  });

      /// Why, 3 to 500 characters; trimmed. Kept on the refund and in the audit log.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;



      /// Where the money goes: `card` (back to the card that paid, as far as it takes it; the rest to the wallet) or `wallet`.
  @JsonKey(
    
    name: r'refundTo',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminRefundReturnedOrderDtoRefundToEnum.unknownDefaultOpenApi,
  )


  final AdminRefundReturnedOrderDtoRefundToEnum refundTo;



      /// How much to refund, in halalas, 1 to what can still be refunded (`refundableHalalas` of the order); left out: all of it. More: REFUND_EXCEEDS_PAID.
          // minimum: 1
          // maximum: 100000000
  @JsonKey(
    
    name: r'refundHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? refundHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminRefundReturnedOrderDto &&
      other.reason == reason &&
      other.refundTo == refundTo &&
      other.refundHalalas == refundHalalas;

    @override
    int get hashCode =>
        reason.hashCode +
        refundTo.hashCode +
        refundHalalas.hashCode;

  factory AdminRefundReturnedOrderDto.fromJson(Map<String, dynamic> json) => _$AdminRefundReturnedOrderDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminRefundReturnedOrderDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Where the money goes: `card` (back to the card that paid, as far as it takes it; the rest to the wallet) or `wallet`.
enum AdminRefundReturnedOrderDtoRefundToEnum {
    /// Where the money goes: `card` (back to the card that paid, as far as it takes it; the rest to the wallet) or `wallet`.
@JsonValue(r'card')
card(r'card'),
    /// Where the money goes: `card` (back to the card that paid, as far as it takes it; the rest to the wallet) or `wallet`.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// Where the money goes: `card` (back to the card that paid, as far as it takes it; the rest to the wallet) or `wallet`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminRefundReturnedOrderDtoRefundToEnum(this.value);

final String value;

@override
String toString() => value;
}



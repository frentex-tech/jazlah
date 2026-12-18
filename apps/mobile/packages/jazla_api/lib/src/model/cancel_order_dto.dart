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

     this.note,

    required  this.refundTo,
  });

      /// Why.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CancelOrderDtoReasonEnum.unknownDefaultOpenApi,
  )


  final CancelOrderDtoReasonEnum reason;



      /// More words, 1 to 500 characters; trimmed. Kept on the order.
  @JsonKey(
    
    name: r'note',
    required: false,
    includeIfNull: false,
  )


  final String? note;



      /// Where the money goes: `card` (back to the card that paid; only when the quote’s `originalAllowed` is true) or `wallet`.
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
      other.note == note &&
      other.refundTo == refundTo;

    @override
    int get hashCode =>
        reason.hashCode +
        note.hashCode +
        refundTo.hashCode;

  factory CancelOrderDto.fromJson(Map<String, dynamic> json) => _$CancelOrderDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CancelOrderDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Why.
enum CancelOrderDtoReasonEnum {
    /// Why.
@JsonValue(r'changed_mind')
changedMind(r'changed_mind'),
    /// Why.
@JsonValue(r'change_address_or_time')
changeAddressOrTime(r'change_address_or_time'),
    /// Why.
@JsonValue(r'better_price')
betterPrice(r'better_price'),
    /// Why.
@JsonValue(r'preparation_delay')
preparationDelay(r'preparation_delay'),
    /// Why.
@JsonValue(r'other')
other(r'other'),
    /// Why.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CancelOrderDtoReasonEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Where the money goes: `card` (back to the card that paid; only when the quote’s `originalAllowed` is true) or `wallet`.
enum CancelOrderDtoRefundToEnum {
    /// Where the money goes: `card` (back to the card that paid; only when the quote’s `originalAllowed` is true) or `wallet`.
@JsonValue(r'card')
card(r'card'),
    /// Where the money goes: `card` (back to the card that paid; only when the quote’s `originalAllowed` is true) or `wallet`.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// Where the money goes: `card` (back to the card that paid; only when the quote’s `originalAllowed` is true) or `wallet`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CancelOrderDtoRefundToEnum(this.value);

final String value;

@override
String toString() => value;
}



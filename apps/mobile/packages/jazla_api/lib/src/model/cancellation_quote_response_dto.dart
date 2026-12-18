//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cancellation_quote_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CancellationQuoteResponseDto {
  /// Returns a new [CancellationQuoteResponseDto] instance.
  CancellationQuoteResponseDto({

    required  this.itemsHalalas,

    required  this.deliveryFeeHalalas,

    required  this.cancellationFeeHalalas,

    required  this.refundHalalas,

    required  this.originalAllowed,

    required  this.cardLast4,
  });

      /// The items, after discounts, in halalas.
  @JsonKey(
    
    name: r'itemsHalalas',
    required: true,
    includeIfNull: false,
  )


  final int itemsHalalas;



      /// The delivery fee, in halalas; 0 for pickup.
  @JsonKey(
    
    name: r'deliveryFeeHalalas',
    required: true,
    includeIfNull: false,
  )


  final int deliveryFeeHalalas;



      /// The cancellation fee kept, in halalas (a setting; 0 before preparing by default).
  @JsonKey(
    
    name: r'cancellationFeeHalalas',
    required: true,
    includeIfNull: false,
  )


  final int cancellationFeeHalalas;



      /// What comes back, in halalas: what was paid minus the fee. 0 for an unpaid order.
  @JsonKey(
    
    name: r'refundHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundHalalas;



      /// Whether the refund can go back to the card that paid (`refundTo: card`); false for cash on delivery and wallet payments.
  @JsonKey(
    
    name: r'originalAllowed',
    required: true,
    includeIfNull: false,
  )


  final bool originalAllowed;



      /// The last 4 digits of that card; null when it cannot go back to a card.
  @JsonKey(
    
    name: r'cardLast4',
    required: true,
    includeIfNull: true,
  )


  final String? cardLast4;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CancellationQuoteResponseDto &&
      other.itemsHalalas == itemsHalalas &&
      other.deliveryFeeHalalas == deliveryFeeHalalas &&
      other.cancellationFeeHalalas == cancellationFeeHalalas &&
      other.refundHalalas == refundHalalas &&
      other.originalAllowed == originalAllowed &&
      other.cardLast4 == cardLast4;

    @override
    int get hashCode =>
        itemsHalalas.hashCode +
        deliveryFeeHalalas.hashCode +
        cancellationFeeHalalas.hashCode +
        refundHalalas.hashCode +
        originalAllowed.hashCode +
        (cardLast4 == null ? 0 : cardLast4.hashCode);

  factory CancellationQuoteResponseDto.fromJson(Map<String, dynamic> json) => _$CancellationQuoteResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CancellationQuoteResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


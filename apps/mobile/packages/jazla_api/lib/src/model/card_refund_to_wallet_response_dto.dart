//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'card_refund_to_wallet_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CardRefundToWalletResponseDto {
  /// Returns a new [CardRefundToWalletResponseDto] instance.
  CardRefundToWalletResponseDto({

    required  this.refundId,

    required  this.amountHalalas,
  });

      /// The new refund to the wallet (UUID), `succeeded`; the card refund is now `failed`.
  @JsonKey(
    
    name: r'refundId',
    required: true,
    includeIfNull: false,
  )


  final String refundId;



      /// How much went to the wallet, in halalas: the card refund’s amount.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CardRefundToWalletResponseDto &&
      other.refundId == refundId &&
      other.amountHalalas == amountHalalas;

    @override
    int get hashCode =>
        refundId.hashCode +
        amountHalalas.hashCode;

  factory CardRefundToWalletResponseDto.fromJson(Map<String, dynamic> json) => _$CardRefundToWalletResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CardRefundToWalletResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


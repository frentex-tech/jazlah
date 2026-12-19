//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/payment_response_dto.dart';
import 'package:jazla_api/src/model/charity_contribution_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'charity_contribution_with_payment_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharityContributionWithPaymentResponseDto {
  /// Returns a new [CharityContributionWithPaymentResponseDto] instance.
  CharityContributionWithPaymentResponseDto({

    required  this.contribution,

    required  this.payment,
  });

      /// The contribution as it is now: `pending_payment` online, `paid` from the wallet.
  @JsonKey(
    
    name: r'contribution',
    required: true,
    includeIfNull: false,
  )


  final CharityContributionResponseDto contribution;



      /// The payment attempt: open `nextAction.redirectUrl`, then poll GET /v1/customer/charity/contributions/{id}. Null when nothing is paid online (wallet only).
  @JsonKey(
    
    name: r'payment',
    required: true,
    includeIfNull: true,
  )


  final PaymentResponseDto? payment;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharityContributionWithPaymentResponseDto &&
      other.contribution == contribution &&
      other.payment == payment;

    @override
    int get hashCode =>
        contribution.hashCode +
        (payment == null ? 0 : payment.hashCode);

  factory CharityContributionWithPaymentResponseDto.fromJson(Map<String, dynamic> json) => _$CharityContributionWithPaymentResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharityContributionWithPaymentResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


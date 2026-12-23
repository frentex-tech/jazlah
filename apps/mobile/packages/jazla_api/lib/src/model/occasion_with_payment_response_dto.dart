//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/payment_response_dto.dart';
import 'package:jazla_api/src/model/occasion_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_with_payment_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionWithPaymentResponseDto {
  /// Returns a new [OccasionWithPaymentResponseDto] instance.
  OccasionWithPaymentResponseDto({

    required  this.occasion,

    required  this.payment,
  });

      /// The request after this call: the part `pending` while its payment runs. Re-read GET …/:id after the return.
  @JsonKey(
    
    name: r'occasion',
    required: true,
    includeIfNull: false,
  )


  final OccasionResponseDto occasion;



      /// The payment attempt: open `nextAction.redirectUrl`, then watch for `nextAction.returnUrl`.
  @JsonKey(
    
    name: r'payment',
    required: true,
    includeIfNull: false,
  )


  final PaymentResponseDto payment;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionWithPaymentResponseDto &&
      other.occasion == occasion &&
      other.payment == payment;

    @override
    int get hashCode =>
        occasion.hashCode +
        payment.hashCode;

  factory OccasionWithPaymentResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionWithPaymentResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionWithPaymentResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


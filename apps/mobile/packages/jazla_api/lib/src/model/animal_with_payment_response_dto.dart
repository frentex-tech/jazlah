//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/reserved_animal_response_dto.dart';
import 'package:jazla_api/src/model/payment_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'animal_with_payment_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AnimalWithPaymentResponseDto {
  /// Returns a new [AnimalWithPaymentResponseDto] instance.
  AnimalWithPaymentResponseDto({

    required  this.animal,

    required  this.payment,
  });

      /// The animal, as the next GET answers it.
  @JsonKey(
    
    name: r'animal',
    required: true,
    includeIfNull: false,
  )


  final ReservedAnimalResponseDto animal;



      /// The payment attempt with its `nextAction`; null for a wallet deposit (no payment record; the animal is already `deposit_paid`).
  @JsonKey(
    
    name: r'payment',
    required: true,
    includeIfNull: true,
  )


  final PaymentResponseDto? payment;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AnimalWithPaymentResponseDto &&
      other.animal == animal &&
      other.payment == payment;

    @override
    int get hashCode =>
        animal.hashCode +
        (payment == null ? 0 : payment.hashCode);

  factory AnimalWithPaymentResponseDto.fromJson(Map<String, dynamic> json) => _$AnimalWithPaymentResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AnimalWithPaymentResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


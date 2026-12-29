//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/day_unavailable_reason.dart';
import 'package:jazla_api/src/model/payment_method_list_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'animal_quote_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AnimalQuoteResponseDto {
  /// Returns a new [AnimalQuoteResponseDto] instance.
  AnimalQuoteResponseDto({

    required  this.agreedPriceHalalas,

    required  this.packagingHalalas,

    required  this.deliveryFeeHalalas,

    required  this.depositHalalas,

    required  this.visitFeeCreditHalalas,

    required  this.totalHalalas,

    required  this.vatHalalas,

    required  this.isAvailable,

    required  this.reason,

    required  this.paymentMethods,
  });

      /// The agreed price in halalas (includes slaughter and cutting).
  @JsonKey(
    
    name: r'agreedPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int agreedPriceHalalas;



      /// The chosen packaging’s price in halalas; 0 without one.
  @JsonKey(
    
    name: r'packagingHalalas',
    required: true,
    includeIfNull: false,
  )


  final int packagingHalalas;



      /// The delivery fee in halalas, by the normal rule; 0 for pickup.
  @JsonKey(
    
    name: r'deliveryFeeHalalas',
    required: true,
    includeIfNull: false,
  )


  final int deliveryFeeHalalas;



      /// The deposit already paid, in halalas, subtracted from the total.
  @JsonKey(
    
    name: r'depositHalalas',
    required: true,
    includeIfNull: false,
  )


  final int depositHalalas;



      /// The visit-fee credit in halalas, subtracted from the total.
  @JsonKey(
    
    name: r'visitFeeCreditHalalas',
    required: true,
    includeIfNull: false,
  )


  final int visitFeeCreditHalalas;



      /// What is paid now, in halalas: agreed + packaging + delivery − deposit − credit.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// The VAT inside the whole sale (total + deposit + credit), in halalas.
  @JsonKey(
    
    name: r'vatHalalas',
    required: true,
    includeIfNull: false,
  )


  final int vatHalalas;



      /// Whether the chosen day can be taken now; false with `reason`.
  @JsonKey(
    
    name: r'isAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool isAvailable;



      /// Why the day can’t be taken (the checkout days’ codes); null when available.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: true,
  unknownEnumValue: DayUnavailableReason.unknownDefaultOpenApi,
  )


  final DayUnavailableReason? reason;



      /// The methods for the total, in the checkout shape and by checkout’s rules.
  @JsonKey(
    
    name: r'paymentMethods',
    required: true,
    includeIfNull: false,
  )


  final PaymentMethodListResponseDto paymentMethods;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AnimalQuoteResponseDto &&
      other.agreedPriceHalalas == agreedPriceHalalas &&
      other.packagingHalalas == packagingHalalas &&
      other.deliveryFeeHalalas == deliveryFeeHalalas &&
      other.depositHalalas == depositHalalas &&
      other.visitFeeCreditHalalas == visitFeeCreditHalalas &&
      other.totalHalalas == totalHalalas &&
      other.vatHalalas == vatHalalas &&
      other.isAvailable == isAvailable &&
      other.reason == reason &&
      other.paymentMethods == paymentMethods;

    @override
    int get hashCode =>
        agreedPriceHalalas.hashCode +
        packagingHalalas.hashCode +
        deliveryFeeHalalas.hashCode +
        depositHalalas.hashCode +
        visitFeeCreditHalalas.hashCode +
        totalHalalas.hashCode +
        vatHalalas.hashCode +
        isAvailable.hashCode +
        (reason == null ? 0 : reason.hashCode) +
        paymentMethods.hashCode;

  factory AnimalQuoteResponseDto.fromJson(Map<String, dynamic> json) => _$AnimalQuoteResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AnimalQuoteResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


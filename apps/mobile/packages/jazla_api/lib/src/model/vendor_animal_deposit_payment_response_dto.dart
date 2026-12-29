//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/payment_status.dart';
import 'package:jazla_api/src/model/payment_occasion_part.dart';
import 'package:jazla_api/src/model/payment_method.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_animal_deposit_payment_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorAnimalDepositPaymentResponseDto {
  /// Returns a new [VendorAnimalDepositPaymentResponseDto] instance.
  VendorAnimalDepositPaymentResponseDto({

    required  this.id,

    required  this.method,

    required  this.status,

    required  this.amountHalalas,

    required  this.createdAt,

     this.occasionPart,
  });

      /// The payment (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// How it is paid.
  @JsonKey(
    
    name: r'method',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PaymentMethod.unknownDefaultOpenApi,
  )


  final PaymentMethod method;



      /// Where it is.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PaymentStatus.unknownDefaultOpenApi,
  )


  final PaymentStatus status;



      /// How much this attempt charges, in halalas (the order total less the wallet part).
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// When it was started (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// The part of an occasion request it pays (`deposit`, `balance`, or `full`); null for every other payment.
  @JsonKey(
    
    name: r'occasionPart',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PaymentOccasionPart.unknownDefaultOpenApi,
  )


  final PaymentOccasionPart? occasionPart;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorAnimalDepositPaymentResponseDto &&
      other.id == id &&
      other.method == method &&
      other.status == status &&
      other.amountHalalas == amountHalalas &&
      other.createdAt == createdAt &&
      other.occasionPart == occasionPart;

    @override
    int get hashCode =>
        id.hashCode +
        method.hashCode +
        status.hashCode +
        amountHalalas.hashCode +
        createdAt.hashCode +
        (occasionPart == null ? 0 : occasionPart.hashCode);

  factory VendorAnimalDepositPaymentResponseDto.fromJson(Map<String, dynamic> json) => _$VendorAnimalDepositPaymentResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorAnimalDepositPaymentResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


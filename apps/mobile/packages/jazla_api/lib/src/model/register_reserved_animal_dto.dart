//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'register_reserved_animal_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RegisterReservedAnimalDto {
  /// Returns a new [RegisterReservedAnimalDto] instance.
  RegisterReservedAnimalDto({

    required  this.productId,

    required  this.sizeId,

    required  this.tagNumber,

     this.weightKg,

     this.ageMonths,

     this.photoMediaId,

    required  this.agreedPriceHalalas,

    required  this.depositHalalas,
  });

      /// The product (UUID): one of this vendor’s active carcass products, from GET /v1/vendor/animals/products.
  @JsonKey(
    
    name: r'productId',
    required: true,
    includeIfNull: false,
  )


  final String productId;



      /// The size (UUID): one of that product’s `sizes[].id`.
  @JsonKey(
    
    name: r'sizeId',
    required: true,
    includeIfNull: false,
  )


  final String sizeId;



      /// The ear tag number, 1 to 32 characters after trimming; unique among this vendor’s animals that are not cancelled (ANIMAL_TAG_TAKEN).
  @JsonKey(
    
    name: r'tagNumber',
    required: true,
    includeIfNull: false,
  )


  final String tagNumber;



      /// The weight in kg, 0.1 to 2000 with at most one decimal; null or left out: not entered.
          // minimum: 0.1
          // maximum: 2000
  @JsonKey(
    
    name: r'weightKg',
    required: false,
    includeIfNull: false,
  )


  final num? weightKg;



      /// The age in months, 0 to 240; null or left out: not entered.
          // minimum: 0
          // maximum: 240
  @JsonKey(
    
    name: r'ageMonths',
    required: false,
    includeIfNull: false,
  )


  final int? ageMonths;



      /// A photo: the vendor’s own confirmed upload of purpose `visits.animal-photo` (MEDIA_NOT_FOUND otherwise); null or left out: none.
  @JsonKey(
    
    name: r'photoMediaId',
    required: false,
    includeIfNull: false,
  )


  final String? photoMediaId;



      /// The agreed price in halalas, VAT included, 1 to 100,000,000; it includes slaughter and cutting («شامل الذبح والتقطيع»).
          // minimum: 1
          // maximum: 100000000
  @JsonKey(
    
    name: r'agreedPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int agreedPriceHalalas;



      /// The deposit in halalas, 0 to the agreed price (ANIMAL_DEPOSIT_TOO_HIGH above it). 0 skips the deposit step: the animal starts `deposit_paid`.
          // minimum: 0
  @JsonKey(
    
    name: r'depositHalalas',
    required: true,
    includeIfNull: false,
  )


  final int depositHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RegisterReservedAnimalDto &&
      other.productId == productId &&
      other.sizeId == sizeId &&
      other.tagNumber == tagNumber &&
      other.weightKg == weightKg &&
      other.ageMonths == ageMonths &&
      other.photoMediaId == photoMediaId &&
      other.agreedPriceHalalas == agreedPriceHalalas &&
      other.depositHalalas == depositHalalas;

    @override
    int get hashCode =>
        productId.hashCode +
        sizeId.hashCode +
        tagNumber.hashCode +
        (weightKg == null ? 0 : weightKg.hashCode) +
        (ageMonths == null ? 0 : ageMonths.hashCode) +
        (photoMediaId == null ? 0 : photoMediaId.hashCode) +
        agreedPriceHalalas.hashCode +
        depositHalalas.hashCode;

  factory RegisterReservedAnimalDto.fromJson(Map<String, dynamic> json) => _$RegisterReservedAnimalDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RegisterReservedAnimalDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


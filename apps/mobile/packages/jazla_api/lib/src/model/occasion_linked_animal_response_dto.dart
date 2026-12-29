//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_animal_ref_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_linked_animal_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionLinkedAnimalResponseDto {
  /// Returns a new [OccasionLinkedAnimalResponseDto] instance.
  OccasionLinkedAnimalResponseDto({

    required  this.id,

    required  this.number,

    required  this.product,

    required  this.size,

    required  this.tagNumber,

    required  this.agreedPriceHalalas,

    required  this.depositHalalas,

    required  this.visitFeeCreditHalalas,

    required  this.prepaidHalalas,
  });

      /// The animal (UUID; GET /v1/customer/animals/{id}).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// A readable reference: `AN-` and 6 digits.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// Its product.
  @JsonKey(
    
    name: r'product',
    required: true,
    includeIfNull: false,
  )


  final OccasionAnimalRefResponseDto product;



      /// Its size.
  @JsonKey(
    
    name: r'size',
    required: true,
    includeIfNull: false,
  )


  final OccasionAnimalRefResponseDto size;



      /// The ear tag number.
  @JsonKey(
    
    name: r'tagNumber',
    required: true,
    includeIfNull: false,
  )


  final String tagNumber;



      /// The agreed price, halalas; the quote’s animal line carries it.
  @JsonKey(
    
    name: r'agreedPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int agreedPriceHalalas;



      /// The deposit paid for the animal, halalas.
  @JsonKey(
    
    name: r'depositHalalas',
    required: true,
    includeIfNull: false,
  )


  final int depositHalalas;



      /// The farm-visit fee credited to the animal, halalas.
  @JsonKey(
    
    name: r'visitFeeCreditHalalas',
    required: true,
    includeIfNull: false,
  )


  final int visitFeeCreditHalalas;



      /// Already paid toward the occasion: deposit + credit, halalas.
  @JsonKey(
    
    name: r'prepaidHalalas',
    required: true,
    includeIfNull: false,
  )


  final int prepaidHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionLinkedAnimalResponseDto &&
      other.id == id &&
      other.number == number &&
      other.product == product &&
      other.size == size &&
      other.tagNumber == tagNumber &&
      other.agreedPriceHalalas == agreedPriceHalalas &&
      other.depositHalalas == depositHalalas &&
      other.visitFeeCreditHalalas == visitFeeCreditHalalas &&
      other.prepaidHalalas == prepaidHalalas;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        product.hashCode +
        size.hashCode +
        tagNumber.hashCode +
        agreedPriceHalalas.hashCode +
        depositHalalas.hashCode +
        visitFeeCreditHalalas.hashCode +
        prepaidHalalas.hashCode;

  factory OccasionLinkedAnimalResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionLinkedAnimalResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionLinkedAnimalResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


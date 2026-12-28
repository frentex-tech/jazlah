//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/product_packaging.dart';
import 'package:json_annotation/json_annotation.dart';

part 'animal_packaging_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AnimalPackagingResponseDto {
  /// Returns a new [AnimalPackagingResponseDto] instance.
  AnimalPackagingResponseDto({

    required  this.packaging,

    required  this.nameAr,

    required  this.nameEn,

    required  this.priceHalalas,

    required  this.isDefault,
  });

      /// The packaging, sent back as `packaging`.
  @JsonKey(
    
    name: r'packaging',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ProductPackaging.unknownDefaultOpenApi,
  )


  final ProductPackaging packaging;



      /// The Arabic name.
  @JsonKey(
    
    name: r'nameAr',
    required: true,
    includeIfNull: false,
  )


  final String nameAr;



      /// The English name.
  @JsonKey(
    
    name: r'nameEn',
    required: true,
    includeIfNull: false,
  )


  final String nameEn;



      /// Its price in halalas, VAT included, added to the order line.
  @JsonKey(
    
    name: r'priceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int priceHalalas;



      /// Whether it is the product’s default packaging.
  @JsonKey(
    
    name: r'isDefault',
    required: true,
    includeIfNull: false,
  )


  final bool isDefault;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AnimalPackagingResponseDto &&
      other.packaging == packaging &&
      other.nameAr == nameAr &&
      other.nameEn == nameEn &&
      other.priceHalalas == priceHalalas &&
      other.isDefault == isDefault;

    @override
    int get hashCode =>
        packaging.hashCode +
        nameAr.hashCode +
        nameEn.hashCode +
        priceHalalas.hashCode +
        isDefault.hashCode;

  factory AnimalPackagingResponseDto.fromJson(Map<String, dynamic> json) => _$AnimalPackagingResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AnimalPackagingResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


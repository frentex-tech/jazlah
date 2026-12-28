//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/reserved_animal_size_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_animal_product_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorAnimalProductResponseDto {
  /// Returns a new [VendorAnimalProductResponseDto] instance.
  VendorAnimalProductResponseDto({

    required  this.id,

    required  this.nameAr,

    required  this.nameEn,

    required  this.sizes,
  });

      /// The id (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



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



      /// Its sizes.
  @JsonKey(
    
    name: r'sizes',
    required: true,
    includeIfNull: false,
  )


  final List<ReservedAnimalSizeResponseDto> sizes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorAnimalProductResponseDto &&
      other.id == id &&
      other.nameAr == nameAr &&
      other.nameEn == nameEn &&
      other.sizes == sizes;

    @override
    int get hashCode =>
        id.hashCode +
        nameAr.hashCode +
        nameEn.hashCode +
        sizes.hashCode;

  factory VendorAnimalProductResponseDto.fromJson(Map<String, dynamic> json) => _$VendorAnimalProductResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorAnimalProductResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reserved_animal_vendor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReservedAnimalVendorResponseDto {
  /// Returns a new [ReservedAnimalVendorResponseDto] instance.
  ReservedAnimalVendorResponseDto({

    required  this.id,

    required  this.nameAr,

    required  this.nameEn,

    required  this.isPlatform,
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



      /// Whether it is Jazlah’s own store; only its animals can link to an occasion.
  @JsonKey(
    
    name: r'isPlatform',
    required: true,
    includeIfNull: false,
  )


  final bool isPlatform;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReservedAnimalVendorResponseDto &&
      other.id == id &&
      other.nameAr == nameAr &&
      other.nameEn == nameEn &&
      other.isPlatform == isPlatform;

    @override
    int get hashCode =>
        id.hashCode +
        nameAr.hashCode +
        nameEn.hashCode +
        isPlatform.hashCode;

  factory ReservedAnimalVendorResponseDto.fromJson(Map<String, dynamic> json) => _$ReservedAnimalVendorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReservedAnimalVendorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


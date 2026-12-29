//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reserved_animal_product_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReservedAnimalProductResponseDto {
  /// Returns a new [ReservedAnimalProductResponseDto] instance.
  ReservedAnimalProductResponseDto({

    required  this.id,

    required  this.nameAr,

    required  this.nameEn,

    required  this.imageUrl,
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



      /// The product’s first image; null when it has none.
  @JsonKey(
    
    name: r'imageUrl',
    required: true,
    includeIfNull: true,
  )


  final String? imageUrl;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReservedAnimalProductResponseDto &&
      other.id == id &&
      other.nameAr == nameAr &&
      other.nameEn == nameEn &&
      other.imageUrl == imageUrl;

    @override
    int get hashCode =>
        id.hashCode +
        nameAr.hashCode +
        nameEn.hashCode +
        (imageUrl == null ? 0 : imageUrl.hashCode);

  factory ReservedAnimalProductResponseDto.fromJson(Map<String, dynamic> json) => _$ReservedAnimalProductResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReservedAnimalProductResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'animal_cutting_style_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AnimalCuttingStyleResponseDto {
  /// Returns a new [AnimalCuttingStyleResponseDto] instance.
  AnimalCuttingStyleResponseDto({

    required  this.id,

    required  this.nameAr,

    required  this.nameEn,

    required  this.isDefault,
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



      /// Whether it is the product’s default cut.
  @JsonKey(
    
    name: r'isDefault',
    required: true,
    includeIfNull: false,
  )


  final bool isDefault;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AnimalCuttingStyleResponseDto &&
      other.id == id &&
      other.nameAr == nameAr &&
      other.nameEn == nameEn &&
      other.isDefault == isDefault;

    @override
    int get hashCode =>
        id.hashCode +
        nameAr.hashCode +
        nameEn.hashCode +
        isDefault.hashCode;

  factory AnimalCuttingStyleResponseDto.fromJson(Map<String, dynamic> json) => _$AnimalCuttingStyleResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AnimalCuttingStyleResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


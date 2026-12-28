//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'animal_exclusion_item_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AnimalExclusionItemResponseDto {
  /// Returns a new [AnimalExclusionItemResponseDto] instance.
  AnimalExclusionItemResponseDto({

    required  this.id,

    required  this.nameAr,

    required  this.nameEn,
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





    @override
    bool operator ==(Object other) => identical(this, other) || other is AnimalExclusionItemResponseDto &&
      other.id == id &&
      other.nameAr == nameAr &&
      other.nameEn == nameEn;

    @override
    int get hashCode =>
        id.hashCode +
        nameAr.hashCode +
        nameEn.hashCode;

  factory AnimalExclusionItemResponseDto.fromJson(Map<String, dynamic> json) => _$AnimalExclusionItemResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AnimalExclusionItemResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


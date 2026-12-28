//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'occasion_animal_ref_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionAnimalRefResponseDto {
  /// Returns a new [OccasionAnimalRefResponseDto] instance.
  OccasionAnimalRefResponseDto({

    required  this.id,

    required  this.nameAr,

    required  this.nameEn,
  });

      /// The product or size (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its Arabic name.
  @JsonKey(
    
    name: r'nameAr',
    required: true,
    includeIfNull: false,
  )


  final String nameAr;



      /// Its English name.
  @JsonKey(
    
    name: r'nameEn',
    required: true,
    includeIfNull: false,
  )


  final String nameEn;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionAnimalRefResponseDto &&
      other.id == id &&
      other.nameAr == nameAr &&
      other.nameEn == nameEn;

    @override
    int get hashCode =>
        id.hashCode +
        nameAr.hashCode +
        nameEn.hashCode;

  factory OccasionAnimalRefResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionAnimalRefResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionAnimalRefResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


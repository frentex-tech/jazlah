//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_cook_dish_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionCookDishResponseDto {
  /// Returns a new [OccasionCookDishResponseDto] instance.
  OccasionCookDishResponseDto({

    required  this.id,

    required  this.name,

    required  this.extraHalalas,
  });

      /// The dish (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its name, e.g. «مندي».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The cooking extra per animal, halalas, VAT included.
  @JsonKey(
    
    name: r'extraHalalas',
    required: true,
    includeIfNull: false,
  )


  final int extraHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionCookDishResponseDto &&
      other.id == id &&
      other.name == name &&
      other.extraHalalas == extraHalalas;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        extraHalalas.hashCode;

  factory OccasionCookDishResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionCookDishResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionCookDishResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


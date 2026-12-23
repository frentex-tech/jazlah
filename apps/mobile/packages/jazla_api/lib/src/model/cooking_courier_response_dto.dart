//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cooking_courier_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingCourierResponseDto {
  /// Returns a new [CookingCourierResponseDto] instance.
  CookingCourierResponseDto({

    required  this.name,

    required  this.phone,
  });

      /// The driver’s name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;



      /// The driver’s Saudi mobile, E.164.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: false,
  )


  final String phone;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingCourierResponseDto &&
      other.name == name &&
      other.phone == phone;

    @override
    int get hashCode =>
        name.hashCode +
        phone.hashCode;

  factory CookingCourierResponseDto.fromJson(Map<String, dynamic> json) => _$CookingCourierResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingCourierResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


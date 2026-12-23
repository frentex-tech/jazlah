//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'dish_name_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DishNameDto {
  /// Returns a new [DishNameDto] instance.
  DishNameDto({

    required  this.ar,

    required  this.en,
  });

      /// The name in Arabic, 2 to 60 characters; trimmed. No two dishes share one (letter case ignored): DISH_NAME_TAKEN `field` `ar`.
  @JsonKey(
    
    name: r'ar',
    required: true,
    includeIfNull: false,
  )


  final String ar;



      /// The name in English, 2 to 60 characters; trimmed. No two dishes share one (letter case ignored): DISH_NAME_TAKEN `field` `en`.
  @JsonKey(
    
    name: r'en',
    required: true,
    includeIfNull: false,
  )


  final String en;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DishNameDto &&
      other.ar == ar &&
      other.en == en;

    @override
    int get hashCode =>
        ar.hashCode +
        en.hashCode;

  factory DishNameDto.fromJson(Map<String, dynamic> json) => _$DishNameDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DishNameDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cooking_named_ref_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingNamedRefResponseDto {
  /// Returns a new [CookingNamedRefResponseDto] instance.
  CookingNamedRefResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The dish, kitchen or zone (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingNamedRefResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory CookingNamedRefResponseDto.fromJson(Map<String, dynamic> json) => _$CookingNamedRefResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingNamedRefResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


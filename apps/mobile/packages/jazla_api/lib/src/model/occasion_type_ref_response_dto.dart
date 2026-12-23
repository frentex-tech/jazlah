//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_type_ref_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionTypeRefResponseDto {
  /// Returns a new [OccasionTypeRefResponseDto] instance.
  OccasionTypeRefResponseDto({

    required  this.id,

    required  this.code,

    required  this.name,
  });

      /// The type (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its stable code.
  @JsonKey(
    
    name: r'code',
    required: true,
    includeIfNull: false,
  )


  final String code;



      /// Its name, e.g. «عقيقة».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionTypeRefResponseDto &&
      other.id == id &&
      other.code == code &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        code.hashCode +
        name.hashCode;

  factory OccasionTypeRefResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionTypeRefResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionTypeRefResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'localized_type_name_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LocalizedTypeNameResponseDto {
  /// Returns a new [LocalizedTypeNameResponseDto] instance.
  LocalizedTypeNameResponseDto({

    required  this.ar,

    required  this.en,
  });

      /// In Arabic.
  @JsonKey(
    
    name: r'ar',
    required: true,
    includeIfNull: false,
  )


  final String ar;



      /// In English.
  @JsonKey(
    
    name: r'en',
    required: true,
    includeIfNull: false,
  )


  final String en;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LocalizedTypeNameResponseDto &&
      other.ar == ar &&
      other.en == en;

    @override
    int get hashCode =>
        ar.hashCode +
        en.hashCode;

  factory LocalizedTypeNameResponseDto.fromJson(Map<String, dynamic> json) => _$LocalizedTypeNameResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LocalizedTypeNameResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


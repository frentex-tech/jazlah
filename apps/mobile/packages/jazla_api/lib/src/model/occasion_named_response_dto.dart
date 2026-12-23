//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_named_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionNamedResponseDto {
  /// Returns a new [OccasionNamedResponseDto] instance.
  OccasionNamedResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The option (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its name, e.g. «تقطيع ثلاجة».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionNamedResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory OccasionNamedResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionNamedResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionNamedResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


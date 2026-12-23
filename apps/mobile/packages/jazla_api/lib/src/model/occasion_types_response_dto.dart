//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_type_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_types_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionTypesResponseDto {
  /// Returns a new [OccasionTypesResponseDto] instance.
  OccasionTypesResponseDto({

    required  this.items,
  });

      /// The types, in display order.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionTypeResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionTypesResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory OccasionTypesResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionTypesResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionTypesResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


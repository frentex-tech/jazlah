//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'coverage_cities_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CoverageCitiesResponseDto {
  /// Returns a new [CoverageCitiesResponseDto] instance.
  CoverageCitiesResponseDto({

    required  this.cities,
  });

      /// Every city an active coverage zone names: distinct, in the zones' oldest-first order, as written on the zone (Arabic expected).
  @JsonKey(
    
    name: r'cities',
    required: true,
    includeIfNull: false,
  )


  final List<String> cities;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CoverageCitiesResponseDto &&
      other.cities == cities;

    @override
    int get hashCode =>
        cities.hashCode;

  factory CoverageCitiesResponseDto.fromJson(Map<String, dynamic> json) => _$CoverageCitiesResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CoverageCitiesResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


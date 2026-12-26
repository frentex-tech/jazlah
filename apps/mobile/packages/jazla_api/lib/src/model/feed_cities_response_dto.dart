//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_cities_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedCitiesResponseDto {
  /// Returns a new [FeedCitiesResponseDto] instance.
  FeedCitiesResponseDto({

    required  this.cities,
  });

      /// The coverage cities first in their order, then the other cities of live listings and open buy requests by Arabic name.
  @JsonKey(
    
    name: r'cities',
    required: true,
    includeIfNull: false,
  )


  final List<String> cities;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedCitiesResponseDto &&
      other.cities == cities;

    @override
    int get hashCode =>
        cities.hashCode;

  factory FeedCitiesResponseDto.fromJson(Map<String, dynamic> json) => _$FeedCitiesResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedCitiesResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


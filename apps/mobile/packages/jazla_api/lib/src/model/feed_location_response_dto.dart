//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_location_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedLocationResponseDto {
  /// Returns a new [FeedLocationResponseDto] instance.
  FeedLocationResponseDto({

    required  this.latitude,

    required  this.longitude,
  });

      /// Latitude in decimal degrees.
  @JsonKey(
    
    name: r'latitude',
    required: true,
    includeIfNull: false,
  )


  final num latitude;



      /// Longitude in decimal degrees.
  @JsonKey(
    
    name: r'longitude',
    required: true,
    includeIfNull: false,
  )


  final num longitude;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedLocationResponseDto &&
      other.latitude == latitude &&
      other.longitude == longitude;

    @override
    int get hashCode =>
        latitude.hashCode +
        longitude.hashCode;

  factory FeedLocationResponseDto.fromJson(Map<String, dynamic> json) => _$FeedLocationResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedLocationResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


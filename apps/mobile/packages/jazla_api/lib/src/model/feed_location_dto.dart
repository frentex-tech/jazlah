//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_location_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedLocationDto {
  /// Returns a new [FeedLocationDto] instance.
  FeedLocationDto({

    required  this.latitude,

    required  this.longitude,
  });

      /// Latitude in decimal degrees (WGS 84), 16 to 33.
          // minimum: 16
          // maximum: 33
  @JsonKey(
    
    name: r'latitude',
    required: true,
    includeIfNull: false,
  )


  final num latitude;



      /// Longitude in decimal degrees (WGS 84), 34 to 56.
          // minimum: 34
          // maximum: 56
  @JsonKey(
    
    name: r'longitude',
    required: true,
    includeIfNull: false,
  )


  final num longitude;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedLocationDto &&
      other.latitude == latitude &&
      other.longitude == longitude;

    @override
    int get hashCode =>
        latitude.hashCode +
        longitude.hashCode;

  factory FeedLocationDto.fromJson(Map<String, dynamic> json) => _$FeedLocationDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedLocationDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


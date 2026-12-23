//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_pickup_point_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionPickupPointResponseDto {
  /// Returns a new [OccasionPickupPointResponseDto] instance.
  OccasionPickupPointResponseDto({

    required  this.name,

    required  this.address,

    required  this.latitude,

    required  this.longitude,
  });

      /// The store’s name, e.g. «جزلة».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The address text; null when the store has none.
  @JsonKey(
    
    name: r'address',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? address;



      /// Latitude for the map; null when the store has no map point.
  @JsonKey(
    
    name: r'latitude',
    required: true,
    includeIfNull: true,
  )


  final num? latitude;



      /// Longitude for the map; null when the store has no map point.
  @JsonKey(
    
    name: r'longitude',
    required: true,
    includeIfNull: true,
  )


  final num? longitude;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionPickupPointResponseDto &&
      other.name == name &&
      other.address == address &&
      other.latitude == latitude &&
      other.longitude == longitude;

    @override
    int get hashCode =>
        name.hashCode +
        (address == null ? 0 : address.hashCode) +
        (latitude == null ? 0 : latitude.hashCode) +
        (longitude == null ? 0 : longitude.hashCode);

  factory OccasionPickupPointResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionPickupPointResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionPickupPointResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


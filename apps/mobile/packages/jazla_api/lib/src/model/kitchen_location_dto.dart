//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_location_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenLocationDto {
  /// Returns a new [KitchenLocationDto] instance.
  KitchenLocationDto({

    required  this.lat,

    required  this.lng,
  });

      /// Latitude in decimal degrees (WGS 84).
          // minimum: 16
          // maximum: 33
  @JsonKey(
    
    name: r'lat',
    required: true,
    includeIfNull: false,
  )


  final num lat;



      /// Longitude in decimal degrees (WGS 84).
          // minimum: 34
          // maximum: 56
  @JsonKey(
    
    name: r'lng',
    required: true,
    includeIfNull: false,
  )


  final num lng;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenLocationDto &&
      other.lat == lat &&
      other.lng == lng;

    @override
    int get hashCode =>
        lat.hashCode +
        lng.hashCode;

  factory KitchenLocationDto.fromJson(Map<String, dynamic> json) => _$KitchenLocationDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenLocationDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


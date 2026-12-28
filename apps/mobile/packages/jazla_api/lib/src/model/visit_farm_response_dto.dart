//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/optional_localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_farm_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitFarmResponseDto {
  /// Returns a new [VisitFarmResponseDto] instance.
  VisitFarmResponseDto({

    required  this.latitude,

    required  this.longitude,

    required  this.address,

    required  this.instructions,

    required  this.phone,

    required  this.directionsUrl,
  });

      /// Latitude in degrees.
  @JsonKey(
    
    name: r'latitude',
    required: true,
    includeIfNull: false,
  )


  final num latitude;



      /// Longitude in degrees.
  @JsonKey(
    
    name: r'longitude',
    required: true,
    includeIfNull: false,
  )


  final num longitude;



      /// Free text; null when the vendor gave none.
  @JsonKey(
    
    name: r'address',
    required: true,
    includeIfNull: true,
  )


  final String? address;



      /// The vendor’s arrival notes; null when none, and on the public lists. When set, one language may be null, never both.
  @JsonKey(
    
    name: r'instructions',
    required: true,
    includeIfNull: true,
  )


  final OptionalLocalizedTextResponseDto? instructions;



      /// The store’s contact phone (E.164): only in the customer’s own active booking; null everywhere else.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: true,
  )


  final String? phone;



      /// A Google Maps directions link built from the coordinates. On iOS the app opens Apple Maps with the coordinates itself.
  @JsonKey(
    
    name: r'directionsUrl',
    required: true,
    includeIfNull: false,
  )


  final String directionsUrl;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitFarmResponseDto &&
      other.latitude == latitude &&
      other.longitude == longitude &&
      other.address == address &&
      other.instructions == instructions &&
      other.phone == phone &&
      other.directionsUrl == directionsUrl;

    @override
    int get hashCode =>
        latitude.hashCode +
        longitude.hashCode +
        (address == null ? 0 : address.hashCode) +
        (instructions == null ? 0 : instructions.hashCode) +
        (phone == null ? 0 : phone.hashCode) +
        directionsUrl.hashCode;

  factory VisitFarmResponseDto.fromJson(Map<String, dynamic> json) => _$VisitFarmResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitFarmResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


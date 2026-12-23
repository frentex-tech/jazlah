//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'occasion_address_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionAddressResponseDto {
  /// Returns a new [OccasionAddressResponseDto] instance.
  OccasionAddressResponseDto({

    required  this.savedAddressId,

    required  this.label,

    required  this.city,

    required  this.district,

    required  this.text,

    required  this.latitude,

    required  this.longitude,
  });

      /// The saved address it came from; null once that address is deleted.
  @JsonKey(
    
    name: r'savedAddressId',
    required: true,
    includeIfNull: true,
  )


  final String? savedAddressId;



      /// The customer’s label for it.
  @JsonKey(
    
    name: r'label',
    required: true,
    includeIfNull: false,
  )


  final String label;



      /// The city; null when not given.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final String? city;



      /// The district; null when not given.
  @JsonKey(
    
    name: r'district',
    required: true,
    includeIfNull: true,
  )


  final String? district;



      /// The address on one line, as «العنوان» shows it.
  @JsonKey(
    
    name: r'text',
    required: true,
    includeIfNull: false,
  )


  final String text;



      /// Latitude of the map point.
  @JsonKey(
    
    name: r'latitude',
    required: true,
    includeIfNull: false,
  )


  final num latitude;



      /// Longitude of the map point.
  @JsonKey(
    
    name: r'longitude',
    required: true,
    includeIfNull: false,
  )


  final num longitude;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionAddressResponseDto &&
      other.savedAddressId == savedAddressId &&
      other.label == label &&
      other.city == city &&
      other.district == district &&
      other.text == text &&
      other.latitude == latitude &&
      other.longitude == longitude;

    @override
    int get hashCode =>
        (savedAddressId == null ? 0 : savedAddressId.hashCode) +
        label.hashCode +
        (city == null ? 0 : city.hashCode) +
        (district == null ? 0 : district.hashCode) +
        text.hashCode +
        latitude.hashCode +
        longitude.hashCode;

  factory OccasionAddressResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionAddressResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionAddressResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


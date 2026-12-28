//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_farm_instructions_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_farm_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitFarmDto {
  /// Returns a new [VisitFarmDto] instance.
  VisitFarmDto({

    required  this.latitude,

    required  this.longitude,

    required  this.address,

     this.instructions,
  });

      /// Latitude in degrees, 16 to 33; a JSON number.
          // minimum: 16
          // maximum: 33
  @JsonKey(
    
    name: r'latitude',
    required: true,
    includeIfNull: false,
  )


  final num latitude;



      /// Longitude in degrees, 34 to 56; a JSON number.
          // minimum: 34
          // maximum: 56
  @JsonKey(
    
    name: r'longitude',
    required: true,
    includeIfNull: false,
  )


  final num longitude;



      /// Free text, 2 to 200 characters, or null (blank is null).
  @JsonKey(
    
    name: r'address',
    required: true,
    includeIfNull: true,
  )


  final String? address;



      /// The arrival notes, at least one language; null clears them; left out, they stay. The phone is not sent: it is the store’s contact phone.
  @JsonKey(
    
    name: r'instructions',
    required: false,
    includeIfNull: false,
  )


  final VisitFarmInstructionsDto? instructions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitFarmDto &&
      other.latitude == latitude &&
      other.longitude == longitude &&
      other.address == address &&
      other.instructions == instructions;

    @override
    int get hashCode =>
        latitude.hashCode +
        longitude.hashCode +
        (address == null ? 0 : address.hashCode) +
        (instructions == null ? 0 : instructions.hashCode);

  factory VisitFarmDto.fromJson(Map<String, dynamic> json) => _$VisitFarmDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitFarmDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


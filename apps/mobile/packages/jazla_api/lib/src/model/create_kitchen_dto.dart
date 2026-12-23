//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/kitchen_status.dart';
import 'package:jazla_api/src/model/kitchen_name_dto.dart';
import 'package:jazla_api/src/model/kitchen_location_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_kitchen_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateKitchenDto {
  /// Returns a new [CreateKitchenDto] instance.
  CreateKitchenDto({

    required  this.name,

    required  this.city,

    required  this.address,

    required  this.location,

     this.phone,

    required  this.zoneIds,

    required  this.dishIds,

    required  this.dailyCapacity,

     this.status = KitchenStatus.active,
  });

      /// The kitchen name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final KitchenNameDto name;



      /// The city, 2 to 60 characters after invisible format characters are removed and spaces trimmed.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// The street address, 5 to 200 characters; on the courier's pickup point.
  @JsonKey(
    
    name: r'address',
    required: true,
    includeIfNull: false,
  )


  final String address;



      /// The pickup point on the map. Outside Saudi Arabia: VALIDATION_FAILED on `location` (constraint `isInSaudiArabia`).
  @JsonKey(
    
    name: r'location',
    required: true,
    includeIfNull: false,
  )


  final KitchenLocationDto location;



      /// A Saudi mobile for the pickup point, any common form; stored E.164. Null or left out: none.
  @JsonKey(
    
    name: r'phone',
    required: false,
    includeIfNull: false,
  )


  final String? phone;



      /// The coverage zones the kitchen serves (UUIDs, from GET /v1/admin/coverage-zones), each once. Unknown: NOT_FOUND with `details.field` `zoneIds`.
  @JsonKey(
    
    name: r'zoneIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> zoneIds;



      /// The dishes the kitchen cooks (UUIDs, from GET /v1/admin/dishes), each once. Unknown: NOT_FOUND with `details.field` `dishIds`.
  @JsonKey(
    
    name: r'dishIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> dishIds;



      /// Dishes (the sum of job quantities) the kitchen takes per Riyadh day, 1 to 500.
          // minimum: 1
          // maximum: 500
  @JsonKey(
    
    name: r'dailyCapacity',
    required: true,
    includeIfNull: false,
  )


  final num dailyCapacity;



      /// `paused`: takes no new jobs. Left out: `active`.
  @JsonKey(
    defaultValue: KitchenStatus.active,
    name: r'status',
    required: false,
    includeIfNull: false,
  unknownEnumValue: KitchenStatus.unknownDefaultOpenApi,
  )


  final KitchenStatus? status;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateKitchenDto &&
      other.name == name &&
      other.city == city &&
      other.address == address &&
      other.location == location &&
      other.phone == phone &&
      other.zoneIds == zoneIds &&
      other.dishIds == dishIds &&
      other.dailyCapacity == dailyCapacity &&
      other.status == status;

    @override
    int get hashCode =>
        name.hashCode +
        city.hashCode +
        address.hashCode +
        location.hashCode +
        (phone == null ? 0 : phone.hashCode) +
        zoneIds.hashCode +
        dishIds.hashCode +
        dailyCapacity.hashCode +
        status.hashCode;

  factory CreateKitchenDto.fromJson(Map<String, dynamic> json) => _$CreateKitchenDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateKitchenDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


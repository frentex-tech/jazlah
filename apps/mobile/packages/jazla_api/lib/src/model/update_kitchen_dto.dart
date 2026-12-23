//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/kitchen_status.dart';
import 'package:jazla_api/src/model/kitchen_name_dto.dart';
import 'package:jazla_api/src/model/kitchen_location_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_kitchen_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateKitchenDto {
  /// Returns a new [UpdateKitchenDto] instance.
  UpdateKitchenDto({

     this.name,

     this.city,

     this.address,

     this.location,

     this.phone,

     this.zoneIds,

     this.dishIds,

     this.dailyCapacity,

     this.status,
  });

      /// The new name in Arabic and English, both together.
  @JsonKey(
    
    name: r'name',
    required: false,
    includeIfNull: false,
  )


  final KitchenNameDto? name;



      /// The city, 2 to 60 characters.
  @JsonKey(
    
    name: r'city',
    required: false,
    includeIfNull: false,
  )


  final String? city;



      /// The street address, 5 to 200 characters.
  @JsonKey(
    
    name: r'address',
    required: false,
    includeIfNull: false,
  )


  final String? address;



      /// The new pickup point. Outside Saudi Arabia: VALIDATION_FAILED on `location` (constraint `isInSaudiArabia`).
  @JsonKey(
    
    name: r'location',
    required: false,
    includeIfNull: false,
  )


  final KitchenLocationDto? location;



      /// A Saudi mobile, any common form; null removes it.
  @JsonKey(
    
    name: r'phone',
    required: false,
    includeIfNull: false,
  )


  final String? phone;



      /// Replaces the zones served, each once. Unknown: NOT_FOUND with `details.field` `zoneIds`.
  @JsonKey(
    
    name: r'zoneIds',
    required: false,
    includeIfNull: false,
  )


  final List<String>? zoneIds;



      /// Replaces the dishes cooked, each once. Unknown: NOT_FOUND with `details.field` `dishIds`.
  @JsonKey(
    
    name: r'dishIds',
    required: false,
    includeIfNull: false,
  )


  final List<String>? dishIds;



      /// Dishes per Riyadh day, 1 to 500. Below today's load is allowed: it only stops new assignments.
          // minimum: 1
          // maximum: 500
  @JsonKey(
    
    name: r'dailyCapacity',
    required: false,
    includeIfNull: false,
  )


  final num? dailyCapacity;



      /// `paused` stops new jobs (the jobs it has stay); `active` resumes.
  @JsonKey(
    
    name: r'status',
    required: false,
    includeIfNull: false,
  unknownEnumValue: KitchenStatus.unknownDefaultOpenApi,
  )


  final KitchenStatus? status;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateKitchenDto &&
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

  factory UpdateKitchenDto.fromJson(Map<String, dynamic> json) => _$UpdateKitchenDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateKitchenDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


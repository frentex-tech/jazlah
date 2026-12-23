//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/kitchen_dish_response_dto.dart';
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/kitchen_status.dart';
import 'package:jazla_api/src/model/kitchen_location_dto.dart';
import 'package:jazla_api/src/model/kitchen_zone_response_dto.dart';
import 'package:jazla_api/src/model/kitchen_supervisor_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenResponseDto {
  /// Returns a new [KitchenResponseDto] instance.
  KitchenResponseDto({

    required  this.id,

    required  this.name,

    required  this.city,

    required  this.address,

    required  this.location,

    required  this.phone,

    required  this.zones,

    required  this.dishes,

    required  this.dailyCapacity,

    required  this.todayLoad,

    required  this.isFullToday,

    required  this.status,

    required  this.supervisor,

    required  this.usersCount,

    required  this.createdAt,

    required  this.updatedAt,
  });

      /// The kitchen (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The kitchen name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The city.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// The street address.
  @JsonKey(
    
    name: r'address',
    required: true,
    includeIfNull: false,
  )


  final String address;



      /// The courier pickup point.
  @JsonKey(
    
    name: r'location',
    required: true,
    includeIfNull: false,
  )


  final KitchenLocationDto location;



      /// The pickup point mobile, E.164; null when none.
  @JsonKey(
    
    name: r'phone',
    required: true,
    includeIfNull: true,
  )


  final String? phone;



      /// The coverage zones it serves.
  @JsonKey(
    
    name: r'zones',
    required: true,
    includeIfNull: false,
  )


  final List<KitchenZoneResponseDto> zones;



      /// The dishes it cooks.
  @JsonKey(
    
    name: r'dishes',
    required: true,
    includeIfNull: false,
  )


  final List<KitchenDishResponseDto> dishes;



      /// Dishes per Riyadh day.
  @JsonKey(
    
    name: r'dailyCapacity',
    required: true,
    includeIfNull: false,
  )


  final num dailyCapacity;



      /// Dishes booked for today (Riyadh day).
  @JsonKey(
    
    name: r'todayLoad',
    required: true,
    includeIfNull: false,
  )


  final num todayLoad;



      /// `todayLoad >= dailyCapacity`: no new job for today.
  @JsonKey(
    
    name: r'isFullToday',
    required: true,
    includeIfNull: false,
  )


  final bool isFullToday;



      /// `paused`: takes no new jobs, keeps those it has.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: KitchenStatus.unknownDefaultOpenApi,
  )


  final KitchenStatus status;



      /// Its earliest-invited active user; null when none.
  @JsonKey(
    
    name: r'supervisor',
    required: true,
    includeIfNull: true,
  )


  final KitchenSupervisorResponseDto? supervisor;



      /// Its active users.
  @JsonKey(
    
    name: r'usersCount',
    required: true,
    includeIfNull: false,
  )


  final num usersCount;



      /// When it was added (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it last changed (UTC).
  @JsonKey(
    
    name: r'updatedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime updatedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenResponseDto &&
      other.id == id &&
      other.name == name &&
      other.city == city &&
      other.address == address &&
      other.location == location &&
      other.phone == phone &&
      other.zones == zones &&
      other.dishes == dishes &&
      other.dailyCapacity == dailyCapacity &&
      other.todayLoad == todayLoad &&
      other.isFullToday == isFullToday &&
      other.status == status &&
      other.supervisor == supervisor &&
      other.usersCount == usersCount &&
      other.createdAt == createdAt &&
      other.updatedAt == updatedAt;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        city.hashCode +
        address.hashCode +
        location.hashCode +
        (phone == null ? 0 : phone.hashCode) +
        zones.hashCode +
        dishes.hashCode +
        dailyCapacity.hashCode +
        todayLoad.hashCode +
        isFullToday.hashCode +
        status.hashCode +
        (supervisor == null ? 0 : supervisor.hashCode) +
        usersCount.hashCode +
        createdAt.hashCode +
        updatedAt.hashCode;

  factory KitchenResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


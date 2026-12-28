//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_week_slots_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_admin_visit_settings_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateAdminVisitSettingsDto {
  /// Returns a new [UpdateAdminVisitSettingsDto] instance.
  UpdateAdminVisitSettingsDto({

    required  this.defaultSlots,

    required  this.maxVisitorsPerBooking,

    required  this.bookingHorizonDays,

    required  this.minLeadMinutes,

    required  this.depositPayHours,
  });

      /// The default slots per weekday (`visits.defaultSlots`); each list follows the slot rules (at most 8, 15-minute steps, in order, no overlap, capacity 1 to 500), or VALIDATION_FAILED on `defaultSlots.<weekday>`.
  @JsonKey(
    
    name: r'defaultSlots',
    required: true,
    includeIfNull: false,
  )


  final VisitWeekSlotsDto defaultSlots;



      /// Most visitors in one booking, 1 to 50.
          // minimum: 1
          // maximum: 50
  @JsonKey(
    
    name: r'maxVisitorsPerBooking',
    required: true,
    includeIfNull: false,
  )


  final int maxVisitorsPerBooking;



      /// How many days ahead customers can book, 1 to 90.
          // minimum: 1
          // maximum: 90
  @JsonKey(
    
    name: r'bookingHorizonDays',
    required: true,
    includeIfNull: false,
  )


  final int bookingHorizonDays;



      /// A slot starting sooner than this many minutes is not shown or bookable, 0 to 1440.
          // minimum: 0
          // maximum: 1440
  @JsonKey(
    
    name: r'minLeadMinutes',
    required: true,
    includeIfNull: false,
  )


  final int minLeadMinutes;



      /// Hours a reserved animal’s deposit can be paid in (reserved animals, #167), 1 to 168.
          // minimum: 1
          // maximum: 168
  @JsonKey(
    
    name: r'depositPayHours',
    required: true,
    includeIfNull: false,
  )


  final int depositPayHours;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateAdminVisitSettingsDto &&
      other.defaultSlots == defaultSlots &&
      other.maxVisitorsPerBooking == maxVisitorsPerBooking &&
      other.bookingHorizonDays == bookingHorizonDays &&
      other.minLeadMinutes == minLeadMinutes &&
      other.depositPayHours == depositPayHours;

    @override
    int get hashCode =>
        defaultSlots.hashCode +
        maxVisitorsPerBooking.hashCode +
        bookingHorizonDays.hashCode +
        minLeadMinutes.hashCode +
        depositPayHours.hashCode;

  factory UpdateAdminVisitSettingsDto.fromJson(Map<String, dynamic> json) => _$UpdateAdminVisitSettingsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateAdminVisitSettingsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


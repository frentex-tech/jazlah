//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_week_slots_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_visit_settings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminVisitSettingsResponseDto {
  /// Returns a new [AdminVisitSettingsResponseDto] instance.
  AdminVisitSettingsResponseDto({

    required  this.defaultSlots,

    required  this.maxVisitorsPerBooking,

    required  this.bookingHorizonDays,

    required  this.minLeadMinutes,

    required  this.depositPayHours,
  });

      /// The default slots per weekday; a vendor can override them.
  @JsonKey(
    
    name: r'defaultSlots',
    required: true,
    includeIfNull: false,
  )


  final VisitWeekSlotsResponseDto defaultSlots;



      /// Most visitors in one booking.
  @JsonKey(
    
    name: r'maxVisitorsPerBooking',
    required: true,
    includeIfNull: false,
  )


  final int maxVisitorsPerBooking;



      /// How many days ahead customers can book.
  @JsonKey(
    
    name: r'bookingHorizonDays',
    required: true,
    includeIfNull: false,
  )


  final int bookingHorizonDays;



      /// A slot starting sooner than this many minutes is not bookable.
  @JsonKey(
    
    name: r'minLeadMinutes',
    required: true,
    includeIfNull: false,
  )


  final int minLeadMinutes;



      /// Hours a reserved animal’s deposit can be paid in (#167).
  @JsonKey(
    
    name: r'depositPayHours',
    required: true,
    includeIfNull: false,
  )


  final int depositPayHours;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminVisitSettingsResponseDto &&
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

  factory AdminVisitSettingsResponseDto.fromJson(Map<String, dynamic> json) => _$AdminVisitSettingsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminVisitSettingsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


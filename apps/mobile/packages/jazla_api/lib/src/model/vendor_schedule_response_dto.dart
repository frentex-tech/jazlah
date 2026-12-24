//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/vendor_schedule_day_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_schedule_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorScheduleResponseDto {
  /// Returns a new [VendorScheduleResponseDto] instance.
  VendorScheduleResponseDto({

    required  this.closedWeekdays,

    required  this.ordersPerDay,

    required  this.maxOrdersPerDay,

    required  this.days,
  });

      /// The weekdays the store does not work, 0 Sunday to 6 Saturday.
  @JsonKey(
    
    name: r'closedWeekdays',
    required: true,
    includeIfNull: false,
  )


  final List<int> closedWeekdays;



      /// The orders a day the store set for itself; null: up to `maxOrdersPerDay`.
  @JsonKey(
    
    name: r'ordersPerDay',
    required: true,
    includeIfNull: true,
  )


  final int? ordersPerDay;



      /// The most `ordersPerDay` can be: the limit the admin set.
  @JsonKey(
    
    name: r'maxOrdersPerDay',
    required: true,
    includeIfNull: false,
  )


  final int maxOrdersPerDay;



      /// Every day of the booking horizon from today.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<VendorScheduleDayResponseDto> days;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorScheduleResponseDto &&
      other.closedWeekdays == closedWeekdays &&
      other.ordersPerDay == ordersPerDay &&
      other.maxOrdersPerDay == maxOrdersPerDay &&
      other.days == days;

    @override
    int get hashCode =>
        closedWeekdays.hashCode +
        (ordersPerDay == null ? 0 : ordersPerDay.hashCode) +
        maxOrdersPerDay.hashCode +
        days.hashCode;

  factory VendorScheduleResponseDto.fromJson(Map<String, dynamic> json) => _$VendorScheduleResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorScheduleResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


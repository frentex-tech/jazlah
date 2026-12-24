//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'set_vendor_schedule_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SetVendorScheduleDto {
  /// Returns a new [SetVendorScheduleDto] instance.
  SetVendorScheduleDto({

    required  this.closedWeekdays,

    required  this.ordersPerDay,
  });

      /// The weekdays the store does not work, 0 Sunday to 6 Saturday, each once; empty: it works every day.
  @JsonKey(
    
    name: r'closedWeekdays',
    required: true,
    includeIfNull: false,
  )


  final List<int> closedWeekdays;



      /// The most orders the store takes a day, from 1 to `maxOrdersPerDay`; null: up to `maxOrdersPerDay`.
          // minimum: 1
          // maximum: 100000
  @JsonKey(
    
    name: r'ordersPerDay',
    required: true,
    includeIfNull: true,
  )


  final int? ordersPerDay;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SetVendorScheduleDto &&
      other.closedWeekdays == closedWeekdays &&
      other.ordersPerDay == ordersPerDay;

    @override
    int get hashCode =>
        closedWeekdays.hashCode +
        (ordersPerDay == null ? 0 : ordersPerDay.hashCode);

  factory SetVendorScheduleDto.fromJson(Map<String, dynamic> json) => _$SetVendorScheduleDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SetVendorScheduleDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/adha_board_slot_response_dto.dart';
import 'package:jazla_api/src/model/adha_board_vendor_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_board_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaBoardDayResponseDto {
  /// Returns a new [AdhaBoardDayResponseDto] instance.
  AdhaBoardDayResponseDto({

    required  this.date,

    required  this.label,

    required  this.hijriDay,

    required  this.booked,

    required  this.capacity,

    required  this.percent,

    required  this.status,

    required  this.slots,

    required  this.vendors,
  });

      /// The day, Riyadh `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// Its name: «يوم العيد», then the days of Tashreeq.
  @JsonKey(
    
    name: r'label',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto label;



      /// Its day of Dhu al-Hijjah, 10 to 13.
  @JsonKey(
    
    name: r'hijriDay',
    required: true,
    includeIfNull: false,
  )


  final int hijriDay;



      /// Carcasses booked in orders not cancelled (an unpaid order past its expiry left out).
  @JsonKey(
    
    name: r'booked',
    required: true,
    includeIfNull: false,
  )


  final int booked;



      /// The sum of the slots’ capacities.
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;



      /// floor(booked × 100 / capacity), not capped: bookings can pass a capacity once a vendor unpublishes its Adha products.
  @JsonKey(
    
    name: r'percent',
    required: true,
    includeIfNull: false,
  )


  final int percent;



      /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdhaBoardDayResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final AdhaBoardDayResponseDtoStatusEnum status;



      /// Its slots, by start time.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaBoardSlotResponseDto> slots;



      /// Each vendor counted, and any other with bookings that day, by name; only `vendorId`’s when sent.
  @JsonKey(
    
    name: r'vendors',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaBoardVendorResponseDto> vendors;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaBoardDayResponseDto &&
      other.date == date &&
      other.label == label &&
      other.hijriDay == hijriDay &&
      other.booked == booked &&
      other.capacity == capacity &&
      other.percent == percent &&
      other.status == status &&
      other.slots == slots &&
      other.vendors == vendors;

    @override
    int get hashCode =>
        date.hashCode +
        label.hashCode +
        hijriDay.hashCode +
        booked.hashCode +
        capacity.hashCode +
        percent.hashCode +
        status.hashCode +
        slots.hashCode +
        vendors.hashCode;

  factory AdhaBoardDayResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaBoardDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaBoardDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
enum AdhaBoardDayResponseDtoStatusEnum {
    /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
@JsonValue(r'available')
available(r'available'),
    /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
@JsonValue(r'almost_full')
almostFull(r'almost_full'),
    /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
@JsonValue(r'full')
full(r'full'),
    /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdhaBoardDayResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}



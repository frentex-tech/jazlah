//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_calendar_slot_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_calendar_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitCalendarDayResponseDto {
  /// Returns a new [VisitCalendarDayResponseDto] instance.
  VisitCalendarDayResponseDto({

    required  this.date,

    required  this.source_,

    required  this.closed,

    required  this.slots,

    required  this.keptBookings,

    required  this.bookings,
  });

      /// The Riyadh day, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// What decided the day’s slots: a date override, a weekday override or the admin default.
  @JsonKey(
    
    name: r'source',
    required: true,
    includeIfNull: false,
  unknownEnumValue: VisitCalendarDayResponseDtoSource_Enum.unknownDefaultOpenApi,
  )


  final VisitCalendarDayResponseDtoSource_Enum source_;



      /// True: no visits that day.
  @JsonKey(
    
    name: r'closed',
    required: true,
    includeIfNull: false,
  )


  final bool closed;



      /// The day’s slots in time order; empty when closed.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<VisitCalendarSlotResponseDto> slots;



      /// Active bookings whose start is not one of the day’s slots any more.
  @JsonKey(
    
    name: r'keptBookings',
    required: true,
    includeIfNull: false,
  )


  final int keptBookings;



      /// The day’s active bookings that reached «مؤكدة», kept ones included.
  @JsonKey(
    
    name: r'bookings',
    required: true,
    includeIfNull: false,
  )


  final int bookings;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitCalendarDayResponseDto &&
      other.date == date &&
      other.source_ == source_ &&
      other.closed == closed &&
      other.slots == slots &&
      other.keptBookings == keptBookings &&
      other.bookings == bookings;

    @override
    int get hashCode =>
        date.hashCode +
        source_.hashCode +
        closed.hashCode +
        slots.hashCode +
        keptBookings.hashCode +
        bookings.hashCode;

  factory VisitCalendarDayResponseDto.fromJson(Map<String, dynamic> json) => _$VisitCalendarDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitCalendarDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// What decided the day’s slots: a date override, a weekday override or the admin default.
enum VisitCalendarDayResponseDtoSource_Enum {
    /// What decided the day’s slots: a date override, a weekday override or the admin default.
@JsonValue(r'date')
date(r'date'),
    /// What decided the day’s slots: a date override, a weekday override or the admin default.
@JsonValue(r'weekday')
weekday(r'weekday'),
    /// What decided the day’s slots: a date override, a weekday override or the admin default.
@JsonValue(r'default')
default_(r'default'),
    /// What decided the day’s slots: a date override, a weekday override or the admin default.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const VisitCalendarDayResponseDtoSource_Enum(this.value);

final String value;

@override
String toString() => value;
}



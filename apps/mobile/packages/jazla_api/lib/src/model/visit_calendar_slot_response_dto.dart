//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'visit_calendar_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitCalendarSlotResponseDto {
  /// Returns a new [VisitCalendarSlotResponseDto] instance.
  VisitCalendarSlotResponseDto({

    required  this.start,

    required  this.end,

    required  this.capacity,

    required  this.booked,

    required  this.remaining,
  });

      /// Start, Riyadh time, `HH:mm`.
  @JsonKey(
    
    name: r'start',
    required: true,
    includeIfNull: false,
  )


  final String start;



      /// End, Riyadh time, `HH:mm`.
  @JsonKey(
    
    name: r'end',
    required: true,
    includeIfNull: false,
  )


  final String end;



      /// Visitors the slot takes.
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;



      /// Seats taken (visitors), pending payments included.
  @JsonKey(
    
    name: r'booked',
    required: true,
    includeIfNull: false,
  )


  final int booked;



      /// Seats left, never below 0.
  @JsonKey(
    
    name: r'remaining',
    required: true,
    includeIfNull: false,
  )


  final int remaining;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitCalendarSlotResponseDto &&
      other.start == start &&
      other.end == end &&
      other.capacity == capacity &&
      other.booked == booked &&
      other.remaining == remaining;

    @override
    int get hashCode =>
        start.hashCode +
        end.hashCode +
        capacity.hashCode +
        booked.hashCode +
        remaining.hashCode;

  factory VisitCalendarSlotResponseDto.fromJson(Map<String, dynamic> json) => _$VisitCalendarSlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitCalendarSlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


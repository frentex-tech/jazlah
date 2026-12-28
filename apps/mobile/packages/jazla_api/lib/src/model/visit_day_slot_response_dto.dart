//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'visit_day_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitDaySlotResponseDto {
  /// Returns a new [VisitDaySlotResponseDto] instance.
  VisitDaySlotResponseDto({

    required  this.start,

    required  this.end,

    required  this.capacity,

    required  this.remaining,

    required  this.available,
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



      /// Seats left, never below 0.
  @JsonKey(
    
    name: r'remaining',
    required: true,
    includeIfNull: false,
  )


  final int remaining;



      /// `remaining > 0`.
  @JsonKey(
    
    name: r'available',
    required: true,
    includeIfNull: false,
  )


  final bool available;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitDaySlotResponseDto &&
      other.start == start &&
      other.end == end &&
      other.capacity == capacity &&
      other.remaining == remaining &&
      other.available == available;

    @override
    int get hashCode =>
        start.hashCode +
        end.hashCode +
        capacity.hashCode +
        remaining.hashCode +
        available.hashCode;

  factory VisitDaySlotResponseDto.fromJson(Map<String, dynamic> json) => _$VisitDaySlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitDaySlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


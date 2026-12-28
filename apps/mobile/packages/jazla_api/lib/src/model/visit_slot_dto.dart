//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'visit_slot_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitSlotDto {
  /// Returns a new [VisitSlotDto] instance.
  VisitSlotDto({

    required  this.start,

    required  this.end,

    required  this.capacity,
  });

      /// Start, Riyadh time, `HH:mm` on a 15-minute step (`HH:00`, `HH:15`, `HH:30`, `HH:45`).
  @JsonKey(
    
    name: r'start',
    required: true,
    includeIfNull: false,
  )


  final String start;



      /// End, Riyadh time, `HH:mm` on a 15-minute step, after `start`.
  @JsonKey(
    
    name: r'end',
    required: true,
    includeIfNull: false,
  )


  final String end;



      /// Visitors the slot takes, 1 to 500.
          // minimum: 1
          // maximum: 500
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitSlotDto &&
      other.start == start &&
      other.end == end &&
      other.capacity == capacity;

    @override
    int get hashCode =>
        start.hashCode +
        end.hashCode +
        capacity.hashCode;

  factory VisitSlotDto.fromJson(Map<String, dynamic> json) => _$VisitSlotDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitSlotDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


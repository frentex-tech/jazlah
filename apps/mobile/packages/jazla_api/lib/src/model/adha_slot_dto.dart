//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'adha_slot_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaSlotDto {
  /// Returns a new [AdhaSlotDto] instance.
  AdhaSlotDto({

    required  this.start,

    required  this.end,

    required  this.capacity,
  });

      /// Start, Riyadh time, `HH:mm` (VALIDATION_FAILED `isTimeOfDay`). A slot sent again with the same day and start keeps its id and bookings.
  @JsonKey(
    
    name: r'start',
    required: true,
    includeIfNull: false,
  )


  final String start;



      /// End, Riyadh time, `HH:mm`, after `start` (`endBeforeStart`); slots of one day may not overlap (`overlaps` on `days.<i>.slots.<j>`).
  @JsonKey(
    
    name: r'end',
    required: true,
    includeIfNull: false,
  )


  final String end;



      /// Carcasses each vendor can take in this slot, 1 to 10000. Below what one vendor has already booked: ADHA_CAPACITY_BELOW_BOOKED.
          // minimum: 1
          // maximum: 10000
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaSlotDto &&
      other.start == start &&
      other.end == end &&
      other.capacity == capacity;

    @override
    int get hashCode =>
        start.hashCode +
        end.hashCode +
        capacity.hashCode;

  factory AdhaSlotDto.fromJson(Map<String, dynamic> json) => _$AdhaSlotDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaSlotDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


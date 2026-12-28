//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_slot_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_week_slots_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitWeekSlotsResponseDto {
  /// Returns a new [VisitWeekSlotsResponseDto] instance.
  VisitWeekSlotsResponseDto({

    required  this.sun,

    required  this.mon,

    required  this.tue,

    required  this.wed,

    required  this.thu,

    required  this.fri,

    required  this.sat,
  });

      /// Sunday's slots, in time order; empty: closed.
  @JsonKey(
    
    name: r'sun',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> sun;



      /// Monday's slots, in time order; empty: closed.
  @JsonKey(
    
    name: r'mon',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> mon;



      /// Tuesday's slots, in time order; empty: closed.
  @JsonKey(
    
    name: r'tue',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> tue;



      /// Wednesday's slots, in time order; empty: closed.
  @JsonKey(
    
    name: r'wed',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> wed;



      /// Thursday's slots, in time order; empty: closed.
  @JsonKey(
    
    name: r'thu',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> thu;



      /// Friday's slots, in time order; empty: closed.
  @JsonKey(
    
    name: r'fri',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> fri;



      /// Saturday's slots, in time order; empty: closed.
  @JsonKey(
    
    name: r'sat',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> sat;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitWeekSlotsResponseDto &&
      other.sun == sun &&
      other.mon == mon &&
      other.tue == tue &&
      other.wed == wed &&
      other.thu == thu &&
      other.fri == fri &&
      other.sat == sat;

    @override
    int get hashCode =>
        sun.hashCode +
        mon.hashCode +
        tue.hashCode +
        wed.hashCode +
        thu.hashCode +
        fri.hashCode +
        sat.hashCode;

  factory VisitWeekSlotsResponseDto.fromJson(Map<String, dynamic> json) => _$VisitWeekSlotsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitWeekSlotsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


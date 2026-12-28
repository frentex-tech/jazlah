//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_slot_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_week_slots_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitWeekSlotsDto {
  /// Returns a new [VisitWeekSlotsDto] instance.
  VisitWeekSlotsDto({

    required  this.sun,

    required  this.mon,

    required  this.tue,

    required  this.wed,

    required  this.thu,

    required  this.fri,

    required  this.sat,
  });

      /// Sunday's slots, in time order; empty: closed by default.
  @JsonKey(
    
    name: r'sun',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDto> sun;



      /// Monday's slots, in time order; empty: closed by default.
  @JsonKey(
    
    name: r'mon',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDto> mon;



      /// Tuesday's slots, in time order; empty: closed by default.
  @JsonKey(
    
    name: r'tue',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDto> tue;



      /// Wednesday's slots, in time order; empty: closed by default.
  @JsonKey(
    
    name: r'wed',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDto> wed;



      /// Thursday's slots, in time order; empty: closed by default.
  @JsonKey(
    
    name: r'thu',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDto> thu;



      /// Friday's slots, in time order; empty: closed by default.
  @JsonKey(
    
    name: r'fri',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDto> fri;



      /// Saturday's slots, in time order; empty: closed by default.
  @JsonKey(
    
    name: r'sat',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDto> sat;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitWeekSlotsDto &&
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

  factory VisitWeekSlotsDto.fromJson(Map<String, dynamic> json) => _$VisitWeekSlotsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitWeekSlotsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'visit_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitSlotResponseDto {
  /// Returns a new [VisitSlotResponseDto] instance.
  VisitSlotResponseDto({

    required  this.start,

    required  this.end,

    required  this.capacity,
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





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitSlotResponseDto &&
      other.start == start &&
      other.end == end &&
      other.capacity == capacity;

    @override
    int get hashCode =>
        start.hashCode +
        end.hashCode +
        capacity.hashCode;

  factory VisitSlotResponseDto.fromJson(Map<String, dynamic> json) => _$VisitSlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitSlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


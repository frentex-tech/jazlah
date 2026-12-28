//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_slot_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_override_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitOverrideDto {
  /// Returns a new [VisitOverrideDto] instance.
  VisitOverrideDto({

    required  this.closed,

    required  this.slots,
  });

      /// True: no visits that day, with `slots: []`. False needs at least one slot.
  @JsonKey(
    
    name: r'closed',
    required: true,
    includeIfNull: false,
  )


  final bool closed;



      /// The day’s slots, in time order: at most 8, on 15-minute steps, not overlapping, capacity 1 to 500; otherwise VALIDATION_FAILED on `slots`.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDto> slots;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitOverrideDto &&
      other.closed == closed &&
      other.slots == slots;

    @override
    int get hashCode =>
        closed.hashCode +
        slots.hashCode;

  factory VisitOverrideDto.fromJson(Map<String, dynamic> json) => _$VisitOverrideDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitOverrideDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


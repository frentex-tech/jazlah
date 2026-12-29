//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_day_slot_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_slot_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitSlotDayResponseDto {
  /// Returns a new [VisitSlotDayResponseDto] instance.
  VisitSlotDayResponseDto({

    required  this.date,

    required  this.closed,

    required  this.slots,
  });

      /// The Riyadh day, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// True: the vendor is closed that day (no slots). Open with every slot unavailable: «اليوم مكتمل».
  @JsonKey(
    
    name: r'closed',
    required: true,
    includeIfNull: false,
  )


  final bool closed;



      /// The slots in time order; those starting within the lead time are left out.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<VisitDaySlotResponseDto> slots;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitSlotDayResponseDto &&
      other.date == date &&
      other.closed == closed &&
      other.slots == slots;

    @override
    int get hashCode =>
        date.hashCode +
        closed.hashCode +
        slots.hashCode;

  factory VisitSlotDayResponseDto.fromJson(Map<String, dynamic> json) => _$VisitSlotDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitSlotDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


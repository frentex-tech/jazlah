//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_slot_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_date_override_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitDateOverrideResponseDto {
  /// Returns a new [VisitDateOverrideResponseDto] instance.
  VisitDateOverrideResponseDto({

    required  this.date,

    required  this.closed,

    required  this.slots,

    required  this.keptBookings,
  });

      /// The Riyadh day, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// True: no visits that day.
  @JsonKey(
    
    name: r'closed',
    required: true,
    includeIfNull: false,
  )


  final bool closed;



      /// The day’s slots instead of the weekday’s; empty when closed.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> slots;



      /// Active bookings that day whose start is not one of these slots any more: they stay, and the vendor cancels them one by one if needed.
  @JsonKey(
    
    name: r'keptBookings',
    required: true,
    includeIfNull: false,
  )


  final int keptBookings;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitDateOverrideResponseDto &&
      other.date == date &&
      other.closed == closed &&
      other.slots == slots &&
      other.keptBookings == keptBookings;

    @override
    int get hashCode =>
        date.hashCode +
        closed.hashCode +
        slots.hashCode +
        keptBookings.hashCode;

  factory VisitDateOverrideResponseDto.fromJson(Map<String, dynamic> json) => _$VisitDateOverrideResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitDateOverrideResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


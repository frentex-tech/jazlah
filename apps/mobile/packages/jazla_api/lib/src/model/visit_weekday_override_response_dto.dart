//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_slot_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_weekday_override_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitWeekdayOverrideResponseDto {
  /// Returns a new [VisitWeekdayOverrideResponseDto] instance.
  VisitWeekdayOverrideResponseDto({

    required  this.weekday,

    required  this.closed,

    required  this.slots,
  });

      /// The weekday.
  @JsonKey(
    
    name: r'weekday',
    required: true,
    includeIfNull: false,
  unknownEnumValue: VisitWeekdayOverrideResponseDtoWeekdayEnum.unknownDefaultOpenApi,
  )


  final VisitWeekdayOverrideResponseDtoWeekdayEnum weekday;



      /// True: no visits on that weekday.
  @JsonKey(
    
    name: r'closed',
    required: true,
    includeIfNull: false,
  )


  final bool closed;



      /// The weekday’s slots instead of the default; empty when closed.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotResponseDto> slots;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitWeekdayOverrideResponseDto &&
      other.weekday == weekday &&
      other.closed == closed &&
      other.slots == slots;

    @override
    int get hashCode =>
        weekday.hashCode +
        closed.hashCode +
        slots.hashCode;

  factory VisitWeekdayOverrideResponseDto.fromJson(Map<String, dynamic> json) => _$VisitWeekdayOverrideResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitWeekdayOverrideResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The weekday.
enum VisitWeekdayOverrideResponseDtoWeekdayEnum {
    /// The weekday.
@JsonValue(r'sun')
sun(r'sun'),
    /// The weekday.
@JsonValue(r'mon')
mon(r'mon'),
    /// The weekday.
@JsonValue(r'tue')
tue(r'tue'),
    /// The weekday.
@JsonValue(r'wed')
wed(r'wed'),
    /// The weekday.
@JsonValue(r'thu')
thu(r'thu'),
    /// The weekday.
@JsonValue(r'fri')
fri(r'fri'),
    /// The weekday.
@JsonValue(r'sat')
sat(r'sat'),
    /// The weekday.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const VisitWeekdayOverrideResponseDtoWeekdayEnum(this.value);

final String value;

@override
String toString() => value;
}



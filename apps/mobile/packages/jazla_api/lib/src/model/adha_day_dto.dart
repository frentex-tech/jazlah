//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/adha_slot_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_day_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaDayDto {
  /// Returns a new [AdhaDayDto] instance.
  AdhaDayDto({

    required  this.date,

    required  this.methods,

    required  this.cookingAllowed,

    required  this.allowedCutIds,

    required  this.slots,
  });

      /// The day, Riyadh calendar `yyyy-MM-dd` (`isCalendarDate`): from `eidDate` to `eidDate` + 3 (`outsideEidDays`), once (`isNotRepeated`), not in the past unless already saved (`notPast`).
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// How orders of this day are fulfilled: `delivery`, `pickup` or `both`.
  @JsonKey(
    
    name: r'methods',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdhaDayDtoMethodsEnum.unknownDefaultOpenApi,
  )


  final AdhaDayDtoMethodsEnum methods;



      /// Whether a line with a cook option may book this day.
  @JsonKey(
    
    name: r'cookingAllowed',
    required: true,
    includeIfNull: false,
  )


  final bool cookingAllowed;



      /// The cutting styles this day offers, 1 to 50, each an active cutting style (`unknownCut`) named once (`isNotRepeated`); shown in this order.
  @JsonKey(
    
    name: r'allowedCutIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> allowedCutIds;



      /// The booking slots of the day, 1 to 12.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaSlotDto> slots;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaDayDto &&
      other.date == date &&
      other.methods == methods &&
      other.cookingAllowed == cookingAllowed &&
      other.allowedCutIds == allowedCutIds &&
      other.slots == slots;

    @override
    int get hashCode =>
        date.hashCode +
        methods.hashCode +
        cookingAllowed.hashCode +
        allowedCutIds.hashCode +
        slots.hashCode;

  factory AdhaDayDto.fromJson(Map<String, dynamic> json) => _$AdhaDayDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaDayDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// How orders of this day are fulfilled: `delivery`, `pickup` or `both`.
enum AdhaDayDtoMethodsEnum {
    /// How orders of this day are fulfilled: `delivery`, `pickup` or `both`.
@JsonValue(r'delivery')
delivery(r'delivery'),
    /// How orders of this day are fulfilled: `delivery`, `pickup` or `both`.
@JsonValue(r'pickup')
pickup(r'pickup'),
    /// How orders of this day are fulfilled: `delivery`, `pickup` or `both`.
@JsonValue(r'both')
both(r'both'),
    /// How orders of this day are fulfilled: `delivery`, `pickup` or `both`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdhaDayDtoMethodsEnum(this.value);

final String value;

@override
String toString() => value;
}



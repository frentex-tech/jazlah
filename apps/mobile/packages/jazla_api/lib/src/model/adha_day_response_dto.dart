//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/adha_slot_response_dto.dart';
import 'package:jazla_api/src/model/adha_cut_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaDayResponseDto {
  /// Returns a new [AdhaDayResponseDto] instance.
  AdhaDayResponseDto({

    required  this.date,

    required  this.label,

    required  this.hijriDay,

    required  this.methods,

    required  this.cookingAllowed,

    required  this.allowedCuts,

    required  this.slots,

    required  this.capacity,
  });

      /// The day, Riyadh `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// Its name from its offset to `eidDate`: «يوم العيد», then the days of Tashreeq.
  @JsonKey(
    
    name: r'label',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto label;



      /// Its day of Dhu al-Hijjah, 10 to 13.
  @JsonKey(
    
    name: r'hijriDay',
    required: true,
    includeIfNull: false,
  )


  final int hijriDay;



      /// `delivery`, `pickup` or `both`.
  @JsonKey(
    
    name: r'methods',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdhaDayResponseDtoMethodsEnum.unknownDefaultOpenApi,
  )


  final AdhaDayResponseDtoMethodsEnum methods;



      /// Whether a line with a cook option may book this day.
  @JsonKey(
    
    name: r'cookingAllowed',
    required: true,
    includeIfNull: false,
  )


  final bool cookingAllowed;



      /// The cutting styles this day offers, in the order saved.
  @JsonKey(
    
    name: r'allowedCuts',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaCutResponseDto> allowedCuts;



      /// Its slots, by start time.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaSlotResponseDto> slots;



      /// Carcasses per vendor this day: the sum of its slots’ capacities.
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaDayResponseDto &&
      other.date == date &&
      other.label == label &&
      other.hijriDay == hijriDay &&
      other.methods == methods &&
      other.cookingAllowed == cookingAllowed &&
      other.allowedCuts == allowedCuts &&
      other.slots == slots &&
      other.capacity == capacity;

    @override
    int get hashCode =>
        date.hashCode +
        label.hashCode +
        hijriDay.hashCode +
        methods.hashCode +
        cookingAllowed.hashCode +
        allowedCuts.hashCode +
        slots.hashCode +
        capacity.hashCode;

  factory AdhaDayResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `delivery`, `pickup` or `both`.
enum AdhaDayResponseDtoMethodsEnum {
    /// `delivery`, `pickup` or `both`.
@JsonValue(r'delivery')
delivery(r'delivery'),
    /// `delivery`, `pickup` or `both`.
@JsonValue(r'pickup')
pickup(r'pickup'),
    /// `delivery`, `pickup` or `both`.
@JsonValue(r'both')
both(r'both'),
    /// `delivery`, `pickup` or `both`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdhaDayResponseDtoMethodsEnum(this.value);

final String value;

@override
String toString() => value;
}



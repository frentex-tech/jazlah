//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/public_adha_slot_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_adha_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicAdhaDayResponseDto {
  /// Returns a new [PublicAdhaDayResponseDto] instance.
  PublicAdhaDayResponseDto({

    required  this.date,

    required  this.label,

    required  this.hijriDay,

    required  this.methods,

    required  this.cookingAllowed,

    required  this.slots,
  });

      /// The day, Riyadh `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// Its name: «يوم العيد», then the days of Tashreeq.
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
  unknownEnumValue: PublicAdhaDayResponseDtoMethodsEnum.unknownDefaultOpenApi,
  )


  final PublicAdhaDayResponseDtoMethodsEnum methods;



      /// Whether a line with a cook option may book this day.
  @JsonKey(
    
    name: r'cookingAllowed',
    required: true,
    includeIfNull: false,
  )


  final bool cookingAllowed;



      /// Its slots, by start time.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<PublicAdhaSlotResponseDto> slots;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicAdhaDayResponseDto &&
      other.date == date &&
      other.label == label &&
      other.hijriDay == hijriDay &&
      other.methods == methods &&
      other.cookingAllowed == cookingAllowed &&
      other.slots == slots;

    @override
    int get hashCode =>
        date.hashCode +
        label.hashCode +
        hijriDay.hashCode +
        methods.hashCode +
        cookingAllowed.hashCode +
        slots.hashCode;

  factory PublicAdhaDayResponseDto.fromJson(Map<String, dynamic> json) => _$PublicAdhaDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicAdhaDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `delivery`, `pickup` or `both`.
enum PublicAdhaDayResponseDtoMethodsEnum {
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

const PublicAdhaDayResponseDtoMethodsEnum(this.value);

final String value;

@override
String toString() => value;
}



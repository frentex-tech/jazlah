//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/checkout_slot_response_dto.dart';
import 'package:jazla_api/src/model/time_window_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'checkout_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CheckoutDayResponseDto {
  /// Returns a new [CheckoutDayResponseDto] instance.
  CheckoutDayResponseDto({

    required  this.date,

    required  this.isAvailable,

    required  this.reason,

    required  this.window,

    required  this.label,

    required  this.hijriDay,

    required  this.slots,
  });

      /// The day, Riyadh calendar `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// Whether it can be chosen; `false`: shown disabled with `reason`.
  @JsonKey(
    
    name: r'isAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool isAvailable;



      /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: true,
  unknownEnumValue: CheckoutDayResponseDtoReasonEnum.unknownDefaultOpenApi,
  )


  final CheckoutDayResponseDtoReasonEnum? reason;



      /// The delivery window (delivery) or the store’s hours that day (pickup); null when unavailable. An Eid al-Adha day: from its first slot’s start to its last slot’s end.
  @JsonKey(
    
    name: r'window',
    required: true,
    includeIfNull: true,
  )


  final TimeWindowDto? window;



      /// An Eid al-Adha season day’s name («يوم العيد»…); null for an ordinary day.
  @JsonKey(
    
    name: r'label',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? label;



      /// An Eid al-Adha season day’s day of Dhu al-Hijjah (10 to 13); null for an ordinary day.
  @JsonKey(
    
    name: r'hijriDay',
    required: true,
    includeIfNull: true,
  )


  final int? hijriDay;



      /// An Eid al-Adha season day’s slots for the cart’s store, in start order, full ones too (`remaining` 0, `isAvailable` false); null for an ordinary day. The customer picks one.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: true,
  )


  final List<CheckoutSlotResponseDto>? slots;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CheckoutDayResponseDto &&
      other.date == date &&
      other.isAvailable == isAvailable &&
      other.reason == reason &&
      other.window == window &&
      other.label == label &&
      other.hijriDay == hijriDay &&
      other.slots == slots;

    @override
    int get hashCode =>
        date.hashCode +
        isAvailable.hashCode +
        (reason == null ? 0 : reason.hashCode) +
        (window == null ? 0 : window.hashCode) +
        (label == null ? 0 : label.hashCode) +
        (hijriDay == null ? 0 : hijriDay.hashCode) +
        (slots == null ? 0 : slots.hashCode);

  factory CheckoutDayResponseDto.fromJson(Map<String, dynamic> json) => _$CheckoutDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CheckoutDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
enum CheckoutDayResponseDtoReasonEnum {
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'PAST_CUTOFF')
PAST_CUTOFF(r'PAST_CUTOFF'),
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'CLOSED')
CLOSED(r'CLOSED'),
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'FULL')
FULL(r'FULL'),
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'OUTSIDE_HORIZON')
OUTSIDE_HORIZON(r'OUTSIDE_HORIZON'),
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'VENDOR_CLOSED')
VENDOR_CLOSED(r'VENDOR_CLOSED'),
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'CUT_NOT_ALLOWED')
CUT_NOT_ALLOWED(r'CUT_NOT_ALLOWED'),
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'COOKING_NOT_ALLOWED')
COOKING_NOT_ALLOWED(r'COOKING_NOT_ALLOWED'),
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'NOT_SEASON_DAY')
NOT_SEASON_DAY(r'NOT_SEASON_DAY'),
    /// Why not, when `isAvailable` is false; null otherwise. `CUT_NOT_ALLOWED` and `COOKING_NOT_ALLOWED` only for an Eid al-Adha cart (a line’s cut, or a cooked line, not allowed that day); `NOT_SEASON_DAY` only in DAY_NOT_AVAILABLE details.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CheckoutDayResponseDtoReasonEnum(this.value);

final String value;

@override
String toString() => value;
}



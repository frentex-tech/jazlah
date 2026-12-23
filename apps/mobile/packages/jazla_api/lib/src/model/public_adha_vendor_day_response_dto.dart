//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/adha_day_cut_response_dto.dart';
import 'package:jazla_api/src/model/adha_vendor_slot_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_adha_vendor_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicAdhaVendorDayResponseDto {
  /// Returns a new [PublicAdhaVendorDayResponseDto] instance.
  PublicAdhaVendorDayResponseDto({

    required  this.date,

    required  this.label,

    required  this.hijriDay,

    required  this.methods,

    required  this.cookingAllowed,

    required  this.capacity,

    required  this.remaining,

    required  this.isAvailable,

    required  this.slots,

    required  this.cuts,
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
  unknownEnumValue: PublicAdhaVendorDayResponseDtoMethodsEnum.unknownDefaultOpenApi,
  )


  final PublicAdhaVendorDayResponseDtoMethodsEnum methods;



      /// Whether a line with a cook option may book this day.
  @JsonKey(
    
    name: r'cookingAllowed',
    required: true,
    includeIfNull: false,
  )


  final bool cookingAllowed;



      /// The sum of the slots’ capacities, in carcasses for the vendor.
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;



      /// The sum of the slots’ `remaining`.
  @JsonKey(
    
    name: r'remaining',
    required: true,
    includeIfNull: false,
  )


  final int remaining;



      /// False when `remaining` is 0, when `phase` is `closed`, or when the day is past its cut-off (`cutoffs.adha` of the operations settings, or after `lastBookingDate`).
  @JsonKey(
    
    name: r'isAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool isAvailable;



      /// Its slots, by start time.
  @JsonKey(
    
    name: r'slots',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaVendorSlotResponseDto> slots;



      /// The cutting styles the vendor’s visible Adha products offer (only `productId`’s when sent), each with whether this day allows it.
  @JsonKey(
    
    name: r'cuts',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaDayCutResponseDto> cuts;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicAdhaVendorDayResponseDto &&
      other.date == date &&
      other.label == label &&
      other.hijriDay == hijriDay &&
      other.methods == methods &&
      other.cookingAllowed == cookingAllowed &&
      other.capacity == capacity &&
      other.remaining == remaining &&
      other.isAvailable == isAvailable &&
      other.slots == slots &&
      other.cuts == cuts;

    @override
    int get hashCode =>
        date.hashCode +
        label.hashCode +
        hijriDay.hashCode +
        methods.hashCode +
        cookingAllowed.hashCode +
        capacity.hashCode +
        remaining.hashCode +
        isAvailable.hashCode +
        slots.hashCode +
        cuts.hashCode;

  factory PublicAdhaVendorDayResponseDto.fromJson(Map<String, dynamic> json) => _$PublicAdhaVendorDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicAdhaVendorDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `delivery`, `pickup` or `both`.
enum PublicAdhaVendorDayResponseDtoMethodsEnum {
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

const PublicAdhaVendorDayResponseDtoMethodsEnum(this.value);

final String value;

@override
String toString() => value;
}



//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/adha_board_meat_type_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_board_slot_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaBoardSlotResponseDto {
  /// Returns a new [AdhaBoardSlotResponseDto] instance.
  AdhaBoardSlotResponseDto({

    required  this.id,

    required  this.start,

    required  this.end,

    required  this.booked,

    required  this.capacity,

    required  this.percent,

    required  this.status,

    required  this.byMeatType,
  });

      /// The slot (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Start, Riyadh `HH:mm`.
  @JsonKey(
    
    name: r'start',
    required: true,
    includeIfNull: false,
  )


  final String start;



      /// End, Riyadh `HH:mm`.
  @JsonKey(
    
    name: r'end',
    required: true,
    includeIfNull: false,
  )


  final String end;



      /// Carcasses booked in orders not cancelled (an unpaid order past its expiry left out).
  @JsonKey(
    
    name: r'booked',
    required: true,
    includeIfNull: false,
  )


  final int booked;



      /// The slot’s capacity × the vendors counted (`vendorCount`; × 1 with `vendorId`).
  @JsonKey(
    
    name: r'capacity',
    required: true,
    includeIfNull: false,
  )


  final int capacity;



      /// floor(booked × 100 / capacity), not capped: bookings can pass a capacity once a vendor unpublishes its Adha products.
  @JsonKey(
    
    name: r'percent',
    required: true,
    includeIfNull: false,
  )


  final int percent;



      /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdhaBoardSlotResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final AdhaBoardSlotResponseDtoStatusEnum status;



      /// The carcasses booked by the product’s meat type, most first; products without one under `meatTypeId: null`.
  @JsonKey(
    
    name: r'byMeatType',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaBoardMeatTypeResponseDto> byMeatType;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaBoardSlotResponseDto &&
      other.id == id &&
      other.start == start &&
      other.end == end &&
      other.booked == booked &&
      other.capacity == capacity &&
      other.percent == percent &&
      other.status == status &&
      other.byMeatType == byMeatType;

    @override
    int get hashCode =>
        id.hashCode +
        start.hashCode +
        end.hashCode +
        booked.hashCode +
        capacity.hashCode +
        percent.hashCode +
        status.hashCode +
        byMeatType.hashCode;

  factory AdhaBoardSlotResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaBoardSlotResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaBoardSlotResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
enum AdhaBoardSlotResponseDtoStatusEnum {
    /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
@JsonValue(r'available')
available(r'available'),
    /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
@JsonValue(r'almost_full')
almostFull(r'almost_full'),
    /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
@JsonValue(r'full')
full(r'full'),
    /// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdhaBoardSlotResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}



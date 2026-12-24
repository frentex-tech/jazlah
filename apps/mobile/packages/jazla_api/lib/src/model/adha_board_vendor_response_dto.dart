//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'adha_board_vendor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaBoardVendorResponseDto {
  /// Returns a new [AdhaBoardVendorResponseDto] instance.
  AdhaBoardVendorResponseDto({

    required  this.vendorId,

    required  this.name,

    required  this.booked,

    required  this.capacity,

    required  this.percent,

    required  this.status,
  });

      /// The vendor (UUID).
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// The store’s name in the `Accept-Language` language (Arabic by default).
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final String name;



      /// Carcasses booked in orders not cancelled (an unpaid order past its expiry left out).
  @JsonKey(
    
    name: r'booked',
    required: true,
    includeIfNull: false,
  )


  final int booked;



      /// The day’s capacity per vendor (the sum of its slots’).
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
  unknownEnumValue: AdhaBoardVendorResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final AdhaBoardVendorResponseDtoStatusEnum status;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaBoardVendorResponseDto &&
      other.vendorId == vendorId &&
      other.name == name &&
      other.booked == booked &&
      other.capacity == capacity &&
      other.percent == percent &&
      other.status == status;

    @override
    int get hashCode =>
        vendorId.hashCode +
        name.hashCode +
        booked.hashCode +
        capacity.hashCode +
        percent.hashCode +
        status.hashCode;

  factory AdhaBoardVendorResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaBoardVendorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaBoardVendorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).
enum AdhaBoardVendorResponseDtoStatusEnum {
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

const AdhaBoardVendorResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}



//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_slot_day_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_visit_slots_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicVisitSlotsResponseDto {
  /// Returns a new [PublicVisitSlotsResponseDto] instance.
  PublicVisitSlotsResponseDto({

    required  this.vendorId,

    required  this.visitFeeHalalas,

    required  this.feeCreditAvailable,

    required  this.maxVisitorsPerBooking,

    required  this.days,
  });

      /// The vendor.
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// The visit fee per booking in halalas, VAT included; 0: free, no payment step.
  @JsonKey(
    
    name: r'visitFeeHalalas',
    required: true,
    includeIfNull: false,
  )


  final int visitFeeHalalas;



      /// Whether a paid fee comes off the price of an animal registered from the visit, once.
  @JsonKey(
    
    name: r'feeCreditAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool feeCreditAvailable;



      /// Most visitors in one booking.
  @JsonKey(
    
    name: r'maxVisitorsPerBooking',
    required: true,
    includeIfNull: false,
  )


  final int maxVisitorsPerBooking;



      /// The days asked for, from today to the booking horizon.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<VisitSlotDayResponseDto> days;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicVisitSlotsResponseDto &&
      other.vendorId == vendorId &&
      other.visitFeeHalalas == visitFeeHalalas &&
      other.feeCreditAvailable == feeCreditAvailable &&
      other.maxVisitorsPerBooking == maxVisitorsPerBooking &&
      other.days == days;

    @override
    int get hashCode =>
        vendorId.hashCode +
        visitFeeHalalas.hashCode +
        feeCreditAvailable.hashCode +
        maxVisitorsPerBooking.hashCode +
        days.hashCode;

  factory PublicVisitSlotsResponseDto.fromJson(Map<String, dynamic> json) => _$PublicVisitSlotsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicVisitSlotsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


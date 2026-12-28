//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_farm_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_visit_settings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorVisitSettingsResponseDto {
  /// Returns a new [VendorVisitSettingsResponseDto] instance.
  VendorVisitSettingsResponseDto({

    required  this.vendorId,

    required  this.visitsEnabled,

    required  this.visitFeeHalalas,

    required  this.feeCreditAvailable,

    required  this.farm,

    required  this.offered,
  });

      /// The vendor.
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// Whether the admin turned visits on for the vendor.
  @JsonKey(
    
    name: r'visitsEnabled',
    required: true,
    includeIfNull: false,
  )


  final bool visitsEnabled;



      /// The visit fee per booking in halalas, VAT included; 0 is free.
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



      /// The farm; null until set.
  @JsonKey(
    
    name: r'farm',
    required: true,
    includeIfNull: true,
  )


  final VisitFarmResponseDto? farm;



      /// Whether customers can see and book the vendor now: visits on, a farm set and the vendor active.
  @JsonKey(
    
    name: r'offered',
    required: true,
    includeIfNull: false,
  )


  final bool offered;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorVisitSettingsResponseDto &&
      other.vendorId == vendorId &&
      other.visitsEnabled == visitsEnabled &&
      other.visitFeeHalalas == visitFeeHalalas &&
      other.feeCreditAvailable == feeCreditAvailable &&
      other.farm == farm &&
      other.offered == offered;

    @override
    int get hashCode =>
        vendorId.hashCode +
        visitsEnabled.hashCode +
        visitFeeHalalas.hashCode +
        feeCreditAvailable.hashCode +
        (farm == null ? 0 : farm.hashCode) +
        offered.hashCode;

  factory VendorVisitSettingsResponseDto.fromJson(Map<String, dynamic> json) => _$VendorVisitSettingsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorVisitSettingsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


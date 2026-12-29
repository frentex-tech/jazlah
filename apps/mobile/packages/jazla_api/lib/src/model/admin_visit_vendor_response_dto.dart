//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/visit_farm_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_visit_vendor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminVisitVendorResponseDto {
  /// Returns a new [AdminVisitVendorResponseDto] instance.
  AdminVisitVendorResponseDto({

    required  this.vendorId,

    required  this.name,

    required  this.isPlatform,

    required  this.status,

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



      /// The store name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// Whether it is the platform’s own store.
  @JsonKey(
    
    name: r'isPlatform',
    required: true,
    includeIfNull: false,
  )


  final bool isPlatform;



      /// The vendor status; a suspended vendor is never offered.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminVisitVendorResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final AdminVisitVendorResponseDtoStatusEnum status;



      /// Whether visits are on for the vendor.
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



      /// Whether a paid fee comes off an animal’s price, once.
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



      /// Whether customers can see and book the vendor now.
  @JsonKey(
    
    name: r'offered',
    required: true,
    includeIfNull: false,
  )


  final bool offered;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminVisitVendorResponseDto &&
      other.vendorId == vendorId &&
      other.name == name &&
      other.isPlatform == isPlatform &&
      other.status == status &&
      other.visitsEnabled == visitsEnabled &&
      other.visitFeeHalalas == visitFeeHalalas &&
      other.feeCreditAvailable == feeCreditAvailable &&
      other.farm == farm &&
      other.offered == offered;

    @override
    int get hashCode =>
        vendorId.hashCode +
        name.hashCode +
        isPlatform.hashCode +
        status.hashCode +
        visitsEnabled.hashCode +
        visitFeeHalalas.hashCode +
        feeCreditAvailable.hashCode +
        (farm == null ? 0 : farm.hashCode) +
        offered.hashCode;

  factory AdminVisitVendorResponseDto.fromJson(Map<String, dynamic> json) => _$AdminVisitVendorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminVisitVendorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The vendor status; a suspended vendor is never offered.
enum AdminVisitVendorResponseDtoStatusEnum {
    /// The vendor status; a suspended vendor is never offered.
@JsonValue(r'active')
active(r'active'),
    /// The vendor status; a suspended vendor is never offered.
@JsonValue(r'suspended')
suspended(r'suspended'),
    /// The vendor status; a suspended vendor is never offered.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminVisitVendorResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}



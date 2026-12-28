//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_farm_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_admin_vendor_visits_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateAdminVendorVisitsDto {
  /// Returns a new [UpdateAdminVendorVisitsDto] instance.
  UpdateAdminVendorVisitsDto({

    required  this.visitsEnabled,

     this.visitFeeHalalas,

     this.feeCreditAvailable,

     this.farm,
  });

      /// Whether the vendor offers visits (with a farm set).
  @JsonKey(
    
    name: r'visitsEnabled',
    required: true,
    includeIfNull: false,
  )


  final bool visitsEnabled;



      /// The visit fee per booking in halalas, VAT included, 0 (free) to 100000.
          // minimum: 0
          // maximum: 100000
  @JsonKey(
    
    name: r'visitFeeHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? visitFeeHalalas;



      /// Whether a paid fee comes off the price of an animal registered from the visit, once.
  @JsonKey(
    
    name: r'feeCreditAvailable',
    required: false,
    includeIfNull: false,
  )


  final bool? feeCreditAvailable;



      /// The farm; null removes it; left out, it stays.
  @JsonKey(
    
    name: r'farm',
    required: false,
    includeIfNull: false,
  )


  final VisitFarmDto? farm;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateAdminVendorVisitsDto &&
      other.visitsEnabled == visitsEnabled &&
      other.visitFeeHalalas == visitFeeHalalas &&
      other.feeCreditAvailable == feeCreditAvailable &&
      other.farm == farm;

    @override
    int get hashCode =>
        visitsEnabled.hashCode +
        visitFeeHalalas.hashCode +
        feeCreditAvailable.hashCode +
        (farm == null ? 0 : farm.hashCode);

  factory UpdateAdminVendorVisitsDto.fromJson(Map<String, dynamic> json) => _$UpdateAdminVendorVisitsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateAdminVendorVisitsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


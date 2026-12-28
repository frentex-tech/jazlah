//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_farm_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_vendor_visit_settings_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateVendorVisitSettingsDto {
  /// Returns a new [UpdateVendorVisitSettingsDto] instance.
  UpdateVendorVisitSettingsDto({

    required  this.visitFeeHalalas,

    required  this.feeCreditAvailable,

    required  this.farm,
  });

      /// The visit fee per booking in halalas, VAT included, 0 (free) to 100000.
          // minimum: 0
          // maximum: 100000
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



      /// The farm; null takes the vendor off the public list.
  @JsonKey(
    
    name: r'farm',
    required: true,
    includeIfNull: true,
  )


  final VisitFarmDto? farm;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateVendorVisitSettingsDto &&
      other.visitFeeHalalas == visitFeeHalalas &&
      other.feeCreditAvailable == feeCreditAvailable &&
      other.farm == farm;

    @override
    int get hashCode =>
        visitFeeHalalas.hashCode +
        feeCreditAvailable.hashCode +
        (farm == null ? 0 : farm.hashCode);

  factory UpdateVendorVisitSettingsDto.fromJson(Map<String, dynamic> json) => _$UpdateVendorVisitSettingsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateVendorVisitSettingsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}


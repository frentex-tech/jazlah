// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_visit_settings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorVisitSettingsResponseDto _$VendorVisitSettingsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorVisitSettingsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'vendorId',
      'visitsEnabled',
      'visitFeeHalalas',
      'feeCreditAvailable',
      'farm',
      'offered',
    ],
  );
  final val = VendorVisitSettingsResponseDto(
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    visitsEnabled: $checkedConvert('visitsEnabled', (v) => v as bool),
    visitFeeHalalas: $checkedConvert(
      'visitFeeHalalas',
      (v) => (v as num).toInt(),
    ),
    feeCreditAvailable: $checkedConvert('feeCreditAvailable', (v) => v as bool),
    farm: $checkedConvert(
      'farm',
      (v) => v == null
          ? null
          : VisitFarmResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    offered: $checkedConvert('offered', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$VendorVisitSettingsResponseDtoToJson(
  VendorVisitSettingsResponseDto instance,
) => <String, dynamic>{
  'vendorId': instance.vendorId,
  'visitsEnabled': instance.visitsEnabled,
  'visitFeeHalalas': instance.visitFeeHalalas,
  'feeCreditAvailable': instance.feeCreditAvailable,
  'farm': instance.farm?.toJson(),
  'offered': instance.offered,
};

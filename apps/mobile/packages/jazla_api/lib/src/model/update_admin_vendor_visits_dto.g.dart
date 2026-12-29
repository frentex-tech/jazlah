// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_admin_vendor_visits_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateAdminVendorVisitsDto _$UpdateAdminVendorVisitsDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateAdminVendorVisitsDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['visitsEnabled']);
  final val = UpdateAdminVendorVisitsDto(
    visitsEnabled: $checkedConvert('visitsEnabled', (v) => v as bool),
    visitFeeHalalas: $checkedConvert(
      'visitFeeHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    feeCreditAvailable: $checkedConvert(
      'feeCreditAvailable',
      (v) => v as bool?,
    ),
    farm: $checkedConvert(
      'farm',
      (v) =>
          v == null ? null : VisitFarmDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$UpdateAdminVendorVisitsDtoToJson(
  UpdateAdminVendorVisitsDto instance,
) => <String, dynamic>{
  'visitsEnabled': instance.visitsEnabled,
  'visitFeeHalalas': ?instance.visitFeeHalalas,
  'feeCreditAvailable': ?instance.feeCreditAvailable,
  'farm': ?instance.farm?.toJson(),
};

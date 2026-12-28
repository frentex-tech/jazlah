// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_vendor_visit_settings_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateVendorVisitSettingsDto _$UpdateVendorVisitSettingsDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateVendorVisitSettingsDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['visitFeeHalalas', 'feeCreditAvailable', 'farm'],
  );
  final val = UpdateVendorVisitSettingsDto(
    visitFeeHalalas: $checkedConvert(
      'visitFeeHalalas',
      (v) => (v as num).toInt(),
    ),
    feeCreditAvailable: $checkedConvert('feeCreditAvailable', (v) => v as bool),
    farm: $checkedConvert(
      'farm',
      (v) =>
          v == null ? null : VisitFarmDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$UpdateVendorVisitSettingsDtoToJson(
  UpdateVendorVisitSettingsDto instance,
) => <String, dynamic>{
  'visitFeeHalalas': instance.visitFeeHalalas,
  'feeCreditAvailable': instance.feeCreditAvailable,
  'farm': instance.farm?.toJson(),
};

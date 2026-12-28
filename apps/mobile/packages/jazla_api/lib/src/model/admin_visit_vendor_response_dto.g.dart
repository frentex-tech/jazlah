// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_visit_vendor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminVisitVendorResponseDto _$AdminVisitVendorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminVisitVendorResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'vendorId',
      'name',
      'isPlatform',
      'status',
      'visitsEnabled',
      'visitFeeHalalas',
      'feeCreditAvailable',
      'farm',
      'offered',
    ],
  );
  final val = AdminVisitVendorResponseDto(
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    isPlatform: $checkedConvert('isPlatform', (v) => v as bool),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdminVisitVendorResponseDtoStatusEnumEnumMap,
        v,
        unknownValue:
            AdminVisitVendorResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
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

Map<String, dynamic> _$AdminVisitVendorResponseDtoToJson(
  AdminVisitVendorResponseDto instance,
) => <String, dynamic>{
  'vendorId': instance.vendorId,
  'name': instance.name.toJson(),
  'isPlatform': instance.isPlatform,
  'status': _$AdminVisitVendorResponseDtoStatusEnumEnumMap[instance.status]!,
  'visitsEnabled': instance.visitsEnabled,
  'visitFeeHalalas': instance.visitFeeHalalas,
  'feeCreditAvailable': instance.feeCreditAvailable,
  'farm': instance.farm?.toJson(),
  'offered': instance.offered,
};

const _$AdminVisitVendorResponseDtoStatusEnumEnumMap = {
  AdminVisitVendorResponseDtoStatusEnum.active: 'active',
  AdminVisitVendorResponseDtoStatusEnum.suspended: 'suspended',
  AdminVisitVendorResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_adha_vendor_days_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicAdhaVendorDaysResponseDto _$PublicAdhaVendorDaysResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicAdhaVendorDaysResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['vendorId', 'phase', 'days']);
  final val = PublicAdhaVendorDaysResponseDto(
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    phase: $checkedConvert(
      'phase',
      (v) => $enumDecode(
        _$PublicAdhaVendorDaysResponseDtoPhaseEnumEnumMap,
        v,
        unknownValue:
            PublicAdhaVendorDaysResponseDtoPhaseEnum.unknownDefaultOpenApi,
      ),
    ),
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map(
            (e) => PublicAdhaVendorDayResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicAdhaVendorDaysResponseDtoToJson(
  PublicAdhaVendorDaysResponseDto instance,
) => <String, dynamic>{
  'vendorId': instance.vendorId,
  'phase': _$PublicAdhaVendorDaysResponseDtoPhaseEnumEnumMap[instance.phase]!,
  'days': instance.days.map((e) => e.toJson()).toList(),
};

const _$PublicAdhaVendorDaysResponseDtoPhaseEnumEnumMap = {
  PublicAdhaVendorDaysResponseDtoPhaseEnum.closed: 'closed',
  PublicAdhaVendorDaysResponseDtoPhaseEnum.early: 'early',
  PublicAdhaVendorDaysResponseDtoPhaseEnum.direct: 'direct',
  PublicAdhaVendorDaysResponseDtoPhaseEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

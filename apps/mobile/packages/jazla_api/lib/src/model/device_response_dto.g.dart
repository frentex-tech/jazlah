// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'device_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DeviceResponseDto _$DeviceResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DeviceResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'platform', 'appVersion']);
      final val = DeviceResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        platform: $checkedConvert(
          'platform',
          (v) => $enumDecode(
            _$DeviceResponseDtoPlatformEnumEnumMap,
            v,
            unknownValue: DeviceResponseDtoPlatformEnum.unknownDefaultOpenApi,
          ),
        ),
        appVersion: $checkedConvert('appVersion', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$DeviceResponseDtoToJson(DeviceResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'platform': _$DeviceResponseDtoPlatformEnumEnumMap[instance.platform]!,
      'appVersion': instance.appVersion,
    };

const _$DeviceResponseDtoPlatformEnumEnumMap = {
  DeviceResponseDtoPlatformEnum.ios: 'ios',
  DeviceResponseDtoPlatformEnum.android: 'android',
  DeviceResponseDtoPlatformEnum.web: 'web',
  DeviceResponseDtoPlatformEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

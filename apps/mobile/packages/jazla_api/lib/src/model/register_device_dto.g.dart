// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'register_device_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RegisterDeviceDto _$RegisterDeviceDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RegisterDeviceDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['fcmToken', 'platform', 'appVersion'],
      );
      final val = RegisterDeviceDto(
        fcmToken: $checkedConvert('fcmToken', (v) => v as String),
        platform: $checkedConvert(
          'platform',
          (v) => $enumDecode(
            _$RegisterDeviceDtoPlatformEnumEnumMap,
            v,
            unknownValue: RegisterDeviceDtoPlatformEnum.unknownDefaultOpenApi,
          ),
        ),
        appVersion: $checkedConvert('appVersion', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$RegisterDeviceDtoToJson(RegisterDeviceDto instance) =>
    <String, dynamic>{
      'fcmToken': instance.fcmToken,
      'platform': _$RegisterDeviceDtoPlatformEnumEnumMap[instance.platform]!,
      'appVersion': instance.appVersion,
    };

const _$RegisterDeviceDtoPlatformEnumEnumMap = {
  RegisterDeviceDtoPlatformEnum.ios: 'ios',
  RegisterDeviceDtoPlatformEnum.android: 'android',
  RegisterDeviceDtoPlatformEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

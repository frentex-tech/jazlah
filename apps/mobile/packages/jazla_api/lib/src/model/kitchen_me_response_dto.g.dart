// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_me_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenMeResponseDto _$KitchenMeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenMeResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'userId',
      'phone',
      'audience',
      'organisationId',
      'sessionId',
      'kitchen',
    ],
  );
  final val = KitchenMeResponseDto(
    userId: $checkedConvert('userId', (v) => v as String),
    phone: $checkedConvert('phone', (v) => v as String),
    audience: $checkedConvert(
      'audience',
      (v) => $enumDecode(
        _$KitchenMeResponseDtoAudienceEnumEnumMap,
        v,
        unknownValue: KitchenMeResponseDtoAudienceEnum.unknownDefaultOpenApi,
      ),
    ),
    organisationId: $checkedConvert('organisationId', (v) => v as String?),
    sessionId: $checkedConvert('sessionId', (v) => v as String),
    kitchen: $checkedConvert(
      'kitchen',
      (v) => v == null
          ? null
          : KitchenSummaryResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$KitchenMeResponseDtoToJson(
  KitchenMeResponseDto instance,
) => <String, dynamic>{
  'userId': instance.userId,
  'phone': instance.phone,
  'audience': _$KitchenMeResponseDtoAudienceEnumEnumMap[instance.audience]!,
  'organisationId': instance.organisationId,
  'sessionId': instance.sessionId,
  'kitchen': instance.kitchen?.toJson(),
};

const _$KitchenMeResponseDtoAudienceEnumEnumMap = {
  KitchenMeResponseDtoAudienceEnum.customer: 'customer',
  KitchenMeResponseDtoAudienceEnum.vendor: 'vendor',
  KitchenMeResponseDtoAudienceEnum.kitchen: 'kitchen',
  KitchenMeResponseDtoAudienceEnum.admin: 'admin',
  KitchenMeResponseDtoAudienceEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

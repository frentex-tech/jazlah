// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'popup_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PopupResponseDto _$PopupResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PopupResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'titleAr',
          'titleEn',
          'bodyAr',
          'bodyEn',
          'imageId',
          'imageUrl',
          'link',
          'frequency',
          'audience',
          'startsAt',
          'endsAt',
          'isActive',
          'isLive',
          'createdAt',
        ],
      );
      final val = PopupResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        titleAr: $checkedConvert('titleAr', (v) => v as String),
        titleEn: $checkedConvert('titleEn', (v) => v as String),
        bodyAr: $checkedConvert('bodyAr', (v) => v as String),
        bodyEn: $checkedConvert('bodyEn', (v) => v as String),
        imageId: $checkedConvert('imageId', (v) => v as String?),
        imageUrl: $checkedConvert('imageUrl', (v) => v as String?),
        link: $checkedConvert(
          'link',
          (v) => v == null
              ? null
              : CmsLinkResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        frequency: $checkedConvert(
          'frequency',
          (v) => $enumDecode(
            _$PopupResponseDtoFrequencyEnumEnumMap,
            v,
            unknownValue: PopupResponseDtoFrequencyEnum.unknownDefaultOpenApi,
          ),
        ),
        audience: $checkedConvert(
          'audience',
          (v) => $enumDecode(
            _$PopupResponseDtoAudienceEnumEnumMap,
            v,
            unknownValue: PopupResponseDtoAudienceEnum.unknownDefaultOpenApi,
          ),
        ),
        startsAt: $checkedConvert(
          'startsAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        endsAt: $checkedConvert(
          'endsAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        isActive: $checkedConvert('isActive', (v) => v as bool),
        isLive: $checkedConvert('isLive', (v) => v as bool),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PopupResponseDtoToJson(PopupResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'titleAr': instance.titleAr,
      'titleEn': instance.titleEn,
      'bodyAr': instance.bodyAr,
      'bodyEn': instance.bodyEn,
      'imageId': instance.imageId,
      'imageUrl': instance.imageUrl,
      'link': instance.link?.toJson(),
      'frequency': _$PopupResponseDtoFrequencyEnumEnumMap[instance.frequency]!,
      'audience': _$PopupResponseDtoAudienceEnumEnumMap[instance.audience]!,
      'startsAt': instance.startsAt?.toIso8601String(),
      'endsAt': instance.endsAt?.toIso8601String(),
      'isActive': instance.isActive,
      'isLive': instance.isLive,
      'createdAt': instance.createdAt.toIso8601String(),
    };

const _$PopupResponseDtoFrequencyEnumEnumMap = {
  PopupResponseDtoFrequencyEnum.once: 'once',
  PopupResponseDtoFrequencyEnum.daily: 'daily',
  PopupResponseDtoFrequencyEnum.everyOpen: 'every_open',
  PopupResponseDtoFrequencyEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$PopupResponseDtoAudienceEnumEnumMap = {
  PopupResponseDtoAudienceEnum.all: 'all',
  PopupResponseDtoAudienceEnum.new_: 'new',
  PopupResponseDtoAudienceEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

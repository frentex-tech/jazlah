// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_popup_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreatePopupDto _$CreatePopupDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreatePopupDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['titleAr', 'titleEn', 'bodyAr', 'bodyEn'],
      );
      final val = CreatePopupDto(
        titleAr: $checkedConvert('titleAr', (v) => v as String),
        titleEn: $checkedConvert('titleEn', (v) => v as String),
        bodyAr: $checkedConvert('bodyAr', (v) => v as String),
        bodyEn: $checkedConvert('bodyEn', (v) => v as String),
        imageId: $checkedConvert('imageId', (v) => v as String?),
        link: $checkedConvert(
          'link',
          (v) =>
              v == null ? null : CmsLinkDto.fromJson(v as Map<String, dynamic>),
        ),
        frequency: $checkedConvert(
          'frequency',
          (v) =>
              $enumDecodeNullable(
                _$CreatePopupDtoFrequencyEnumEnumMap,
                v,
                unknownValue: CreatePopupDtoFrequencyEnum.unknownDefaultOpenApi,
              ) ??
              'once',
        ),
        audience: $checkedConvert(
          'audience',
          (v) =>
              $enumDecodeNullable(
                _$CreatePopupDtoAudienceEnumEnumMap,
                v,
                unknownValue: CreatePopupDtoAudienceEnum.unknownDefaultOpenApi,
              ) ??
              'all',
        ),
        startsAt: $checkedConvert(
          'startsAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        endsAt: $checkedConvert(
          'endsAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        isActive: $checkedConvert('isActive', (v) => v as bool? ?? true),
      );
      return val;
    });

Map<String, dynamic> _$CreatePopupDtoToJson(CreatePopupDto instance) =>
    <String, dynamic>{
      'titleAr': instance.titleAr,
      'titleEn': instance.titleEn,
      'bodyAr': instance.bodyAr,
      'bodyEn': instance.bodyEn,
      'imageId': ?instance.imageId,
      'link': ?instance.link?.toJson(),
      'frequency': ?_$CreatePopupDtoFrequencyEnumEnumMap[instance.frequency],
      'audience': ?_$CreatePopupDtoAudienceEnumEnumMap[instance.audience],
      'startsAt': ?instance.startsAt?.toIso8601String(),
      'endsAt': ?instance.endsAt?.toIso8601String(),
      'isActive': ?instance.isActive,
    };

const _$CreatePopupDtoFrequencyEnumEnumMap = {
  CreatePopupDtoFrequencyEnum.once: 'once',
  CreatePopupDtoFrequencyEnum.daily: 'daily',
  CreatePopupDtoFrequencyEnum.everyOpen: 'every_open',
  CreatePopupDtoFrequencyEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CreatePopupDtoAudienceEnumEnumMap = {
  CreatePopupDtoAudienceEnum.all: 'all',
  CreatePopupDtoAudienceEnum.new_: 'new',
  CreatePopupDtoAudienceEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

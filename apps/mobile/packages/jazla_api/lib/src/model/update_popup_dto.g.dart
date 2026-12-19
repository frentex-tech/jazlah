// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_popup_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdatePopupDto _$UpdatePopupDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdatePopupDto', json, ($checkedConvert) {
      final val = UpdatePopupDto(
        titleAr: $checkedConvert('titleAr', (v) => v as String?),
        titleEn: $checkedConvert('titleEn', (v) => v as String?),
        bodyAr: $checkedConvert('bodyAr', (v) => v as String?),
        bodyEn: $checkedConvert('bodyEn', (v) => v as String?),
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
                _$UpdatePopupDtoFrequencyEnumEnumMap,
                v,
                unknownValue: UpdatePopupDtoFrequencyEnum.unknownDefaultOpenApi,
              ) ??
              'once',
        ),
        audience: $checkedConvert(
          'audience',
          (v) =>
              $enumDecodeNullable(
                _$UpdatePopupDtoAudienceEnumEnumMap,
                v,
                unknownValue: UpdatePopupDtoAudienceEnum.unknownDefaultOpenApi,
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

Map<String, dynamic> _$UpdatePopupDtoToJson(UpdatePopupDto instance) =>
    <String, dynamic>{
      'titleAr': ?instance.titleAr,
      'titleEn': ?instance.titleEn,
      'bodyAr': ?instance.bodyAr,
      'bodyEn': ?instance.bodyEn,
      'imageId': ?instance.imageId,
      'link': ?instance.link?.toJson(),
      'frequency': ?_$UpdatePopupDtoFrequencyEnumEnumMap[instance.frequency],
      'audience': ?_$UpdatePopupDtoAudienceEnumEnumMap[instance.audience],
      'startsAt': ?instance.startsAt?.toIso8601String(),
      'endsAt': ?instance.endsAt?.toIso8601String(),
      'isActive': ?instance.isActive,
    };

const _$UpdatePopupDtoFrequencyEnumEnumMap = {
  UpdatePopupDtoFrequencyEnum.once: 'once',
  UpdatePopupDtoFrequencyEnum.daily: 'daily',
  UpdatePopupDtoFrequencyEnum.everyOpen: 'every_open',
  UpdatePopupDtoFrequencyEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$UpdatePopupDtoAudienceEnumEnumMap = {
  UpdatePopupDtoAudienceEnum.all: 'all',
  UpdatePopupDtoAudienceEnum.new_: 'new',
  UpdatePopupDtoAudienceEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

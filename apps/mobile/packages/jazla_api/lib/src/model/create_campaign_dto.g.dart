// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_campaign_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateCampaignDto _$CreateCampaignDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateCampaignDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'titleAr',
          'titleEn',
          'bodyAr',
          'bodyEn',
          'segment',
        ],
      );
      final val = CreateCampaignDto(
        titleAr: $checkedConvert('titleAr', (v) => v as String),
        titleEn: $checkedConvert('titleEn', (v) => v as String),
        bodyAr: $checkedConvert('bodyAr', (v) => v as String),
        bodyEn: $checkedConvert('bodyEn', (v) => v as String),
        segment: $checkedConvert(
          'segment',
          (v) => CampaignSegmentDto.fromJson(v as Map<String, dynamic>),
        ),
        link: $checkedConvert(
          'link',
          (v) => v == null
              ? null
              : CampaignLinkDto.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CreateCampaignDtoToJson(CreateCampaignDto instance) =>
    <String, dynamic>{
      'titleAr': instance.titleAr,
      'titleEn': instance.titleEn,
      'bodyAr': instance.bodyAr,
      'bodyEn': instance.bodyEn,
      'segment': instance.segment.toJson(),
      'link': ?instance.link?.toJson(),
    };

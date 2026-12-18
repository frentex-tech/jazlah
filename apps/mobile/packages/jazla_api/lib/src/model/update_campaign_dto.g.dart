// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_campaign_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateCampaignDto _$UpdateCampaignDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateCampaignDto', json, ($checkedConvert) {
      final val = UpdateCampaignDto(
        titleAr: $checkedConvert('titleAr', (v) => v as String?),
        titleEn: $checkedConvert('titleEn', (v) => v as String?),
        bodyAr: $checkedConvert('bodyAr', (v) => v as String?),
        bodyEn: $checkedConvert('bodyEn', (v) => v as String?),
        segment: $checkedConvert(
          'segment',
          (v) => v == null
              ? null
              : CampaignSegmentDto.fromJson(v as Map<String, dynamic>),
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

Map<String, dynamic> _$UpdateCampaignDtoToJson(UpdateCampaignDto instance) =>
    <String, dynamic>{
      'titleAr': ?instance.titleAr,
      'titleEn': ?instance.titleEn,
      'bodyAr': ?instance.bodyAr,
      'bodyEn': ?instance.bodyEn,
      'segment': ?instance.segment?.toJson(),
      'link': ?instance.link?.toJson(),
    };

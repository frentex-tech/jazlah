// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'preview_campaign_audience_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PreviewCampaignAudienceDto _$PreviewCampaignAudienceDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PreviewCampaignAudienceDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['segment']);
  final val = PreviewCampaignAudienceDto(
    segment: $checkedConvert(
      'segment',
      (v) => CampaignSegmentDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$PreviewCampaignAudienceDtoToJson(
  PreviewCampaignAudienceDto instance,
) => <String, dynamic>{'segment': instance.segment.toJson()};

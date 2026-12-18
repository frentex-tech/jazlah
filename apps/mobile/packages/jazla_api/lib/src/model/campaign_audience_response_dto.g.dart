// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'campaign_audience_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CampaignAudienceResponseDto _$CampaignAudienceResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CampaignAudienceResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['count']);
  final val = CampaignAudienceResponseDto(
    count: $checkedConvert('count', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$CampaignAudienceResponseDtoToJson(
  CampaignAudienceResponseDto instance,
) => <String, dynamic>{'count': instance.count};

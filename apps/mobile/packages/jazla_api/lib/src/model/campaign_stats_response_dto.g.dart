// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'campaign_stats_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CampaignStatsResponseDto _$CampaignStatsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CampaignStatsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['targeted', 'sent', 'failed', 'readCount', 'skipped'],
  );
  final val = CampaignStatsResponseDto(
    targeted: $checkedConvert('targeted', (v) => (v as num).toInt()),
    sent: $checkedConvert('sent', (v) => (v as num).toInt()),
    failed: $checkedConvert('failed', (v) => (v as num).toInt()),
    readCount: $checkedConvert('readCount', (v) => (v as num).toInt()),
    skipped: $checkedConvert(
      'skipped',
      (v) => CampaignSkippedResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$CampaignStatsResponseDtoToJson(
  CampaignStatsResponseDto instance,
) => <String, dynamic>{
  'targeted': instance.targeted,
  'sent': instance.sent,
  'failed': instance.failed,
  'readCount': instance.readCount,
  'skipped': instance.skipped.toJson(),
};

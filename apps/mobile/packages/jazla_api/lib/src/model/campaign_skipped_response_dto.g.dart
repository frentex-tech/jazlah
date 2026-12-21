// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'campaign_skipped_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CampaignSkippedResponseDto _$CampaignSkippedResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CampaignSkippedResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['dailyCap', 'noConsent', 'unreachable'],
  );
  final val = CampaignSkippedResponseDto(
    dailyCap: $checkedConvert('dailyCap', (v) => (v as num).toInt()),
    noConsent: $checkedConvert('noConsent', (v) => (v as num).toInt()),
    unreachable: $checkedConvert('unreachable', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$CampaignSkippedResponseDtoToJson(
  CampaignSkippedResponseDto instance,
) => <String, dynamic>{
  'dailyCap': instance.dailyCap,
  'noConsent': instance.noConsent,
  'unreachable': instance.unreachable,
};

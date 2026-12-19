// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'send_campaign_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SendCampaignDto _$SendCampaignDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SendCampaignDto', json, ($checkedConvert) {
      final val = SendCampaignDto(
        scheduledAt: $checkedConvert(
          'scheduledAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$SendCampaignDtoToJson(SendCampaignDto instance) =>
    <String, dynamic>{'scheduledAt': ?instance.scheduledAt?.toIso8601String()};

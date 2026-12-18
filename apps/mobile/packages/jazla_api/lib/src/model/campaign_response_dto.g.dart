// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'campaign_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CampaignResponseDto _$CampaignResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CampaignResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'titleAr',
          'titleEn',
          'bodyAr',
          'bodyEn',
          'segment',
          'status',
          'scheduledAt',
          'sentAt',
          'recipients',
          'createdAt',
        ],
      );
      final val = CampaignResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        titleAr: $checkedConvert('titleAr', (v) => v as String),
        titleEn: $checkedConvert('titleEn', (v) => v as String),
        bodyAr: $checkedConvert('bodyAr', (v) => v as String),
        bodyEn: $checkedConvert('bodyEn', (v) => v as String),
        segment: $checkedConvert(
          'segment',
          (v) => CampaignSegmentResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        status: $checkedConvert(
          'status',
          (v) => $enumDecode(
            _$CampaignResponseDtoStatusEnumEnumMap,
            v,
            unknownValue: CampaignResponseDtoStatusEnum.unknownDefaultOpenApi,
          ),
        ),
        scheduledAt: $checkedConvert(
          'scheduledAt',
          (v) => DateTime.parse(v as String),
        ),
        sentAt: $checkedConvert(
          'sentAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        recipients: $checkedConvert('recipients', (v) => (v as num?)?.toInt()),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CampaignResponseDtoToJson(
  CampaignResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'titleAr': instance.titleAr,
  'titleEn': instance.titleEn,
  'bodyAr': instance.bodyAr,
  'bodyEn': instance.bodyEn,
  'segment': instance.segment.toJson(),
  'status': _$CampaignResponseDtoStatusEnumEnumMap[instance.status]!,
  'scheduledAt': instance.scheduledAt.toIso8601String(),
  'sentAt': instance.sentAt?.toIso8601String(),
  'recipients': instance.recipients,
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$CampaignResponseDtoStatusEnumEnumMap = {
  CampaignResponseDtoStatusEnum.scheduled: 'scheduled',
  CampaignResponseDtoStatusEnum.sending: 'sending',
  CampaignResponseDtoStatusEnum.sent: 'sent',
  CampaignResponseDtoStatusEnum.cancelled: 'cancelled',
  CampaignResponseDtoStatusEnum.failed: 'failed',
  CampaignResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

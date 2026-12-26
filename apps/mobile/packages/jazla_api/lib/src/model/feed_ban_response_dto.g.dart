// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_ban_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedBanResponseDto _$FeedBanResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FeedBanResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'name',
          'phone',
          'isFeedSeller',
          'feedBanned',
          'feedBannedAt',
          'feedBanReason',
          'bannedBy',
          'reportId',
        ],
      );
      final val = FeedBanResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String?),
        phone: $checkedConvert('phone', (v) => v as String),
        isFeedSeller: $checkedConvert('isFeedSeller', (v) => v as bool),
        feedBanned: $checkedConvert('feedBanned', (v) => v as bool),
        feedBannedAt: $checkedConvert(
          'feedBannedAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        feedBanReason: $checkedConvert('feedBanReason', (v) => v as String?),
        bannedBy: $checkedConvert(
          'bannedBy',
          (v) => v == null
              ? null
              : ModerationUserResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        reportId: $checkedConvert('reportId', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$FeedBanResponseDtoToJson(FeedBanResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'phone': instance.phone,
      'isFeedSeller': instance.isFeedSeller,
      'feedBanned': instance.feedBanned,
      'feedBannedAt': instance.feedBannedAt?.toIso8601String(),
      'feedBanReason': instance.feedBanReason,
      'bannedBy': instance.bannedBy?.toJson(),
      'reportId': instance.reportId,
    };

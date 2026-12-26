// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_buy_request_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedBuyRequestCountsResponseDto
_$AdminFeedBuyRequestCountsResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminFeedBuyRequestCountsResponseDto', json, (
      $checkedConvert,
    ) {
      $checkKeys(
        json,
        requiredKeys: const [
          'reported',
          'open',
          'closed',
          'expired',
          'removed',
        ],
      );
      final val = AdminFeedBuyRequestCountsResponseDto(
        reported: $checkedConvert('reported', (v) => (v as num).toInt()),
        open: $checkedConvert('open', (v) => (v as num).toInt()),
        closed: $checkedConvert('closed', (v) => (v as num).toInt()),
        expired: $checkedConvert('expired', (v) => (v as num).toInt()),
        removed: $checkedConvert('removed', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$AdminFeedBuyRequestCountsResponseDtoToJson(
  AdminFeedBuyRequestCountsResponseDto instance,
) => <String, dynamic>{
  'reported': instance.reported,
  'open': instance.open,
  'closed': instance.closed,
  'expired': instance.expired,
  'removed': instance.removed,
};

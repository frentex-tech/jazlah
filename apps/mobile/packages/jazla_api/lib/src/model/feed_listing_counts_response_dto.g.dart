// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_listing_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedListingCountsResponseDto _$FeedListingCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedListingCountsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['active', 'paused', 'expired', 'removed'],
  );
  final val = FeedListingCountsResponseDto(
    active: $checkedConvert('active', (v) => (v as num).toInt()),
    paused: $checkedConvert('paused', (v) => (v as num).toInt()),
    expired: $checkedConvert('expired', (v) => (v as num).toInt()),
    removed: $checkedConvert('removed', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$FeedListingCountsResponseDtoToJson(
  FeedListingCountsResponseDto instance,
) => <String, dynamic>{
  'active': instance.active,
  'paused': instance.paused,
  'expired': instance.expired,
  'removed': instance.removed,
};

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feature_flags_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeatureFlagsResponseDto _$FeatureFlagsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeatureFlagsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'wallet',
      'complaints',
      'charity',
      'loyalty',
      'campaigns',
      'staffRoles',
      'vendorStories',
      'cancellation',
      'ratings',
      'finance',
      'content',
      'occasions',
      'kitchens',
      'adha',
      'feed',
      'chat',
      'visits',
    ],
  );
  final val = FeatureFlagsResponseDto(
    wallet: $checkedConvert('wallet', (v) => v as bool),
    complaints: $checkedConvert('complaints', (v) => v as bool),
    charity: $checkedConvert('charity', (v) => v as bool),
    loyalty: $checkedConvert('loyalty', (v) => v as bool),
    campaigns: $checkedConvert('campaigns', (v) => v as bool),
    staffRoles: $checkedConvert('staffRoles', (v) => v as bool),
    vendorStories: $checkedConvert('vendorStories', (v) => v as bool),
    cancellation: $checkedConvert('cancellation', (v) => v as bool),
    ratings: $checkedConvert('ratings', (v) => v as bool),
    finance: $checkedConvert('finance', (v) => v as bool),
    content: $checkedConvert('content', (v) => v as bool),
    occasions: $checkedConvert('occasions', (v) => v as bool),
    kitchens: $checkedConvert('kitchens', (v) => v as bool),
    adha: $checkedConvert('adha', (v) => v as bool),
    feed: $checkedConvert('feed', (v) => v as bool),
    chat: $checkedConvert('chat', (v) => v as bool),
    visits: $checkedConvert('visits', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$FeatureFlagsResponseDtoToJson(
  FeatureFlagsResponseDto instance,
) => <String, dynamic>{
  'wallet': instance.wallet,
  'complaints': instance.complaints,
  'charity': instance.charity,
  'loyalty': instance.loyalty,
  'campaigns': instance.campaigns,
  'staffRoles': instance.staffRoles,
  'vendorStories': instance.vendorStories,
  'cancellation': instance.cancellation,
  'ratings': instance.ratings,
  'finance': instance.finance,
  'content': instance.content,
  'occasions': instance.occasions,
  'kitchens': instance.kitchens,
  'adha': instance.adha,
  'feed': instance.feed,
  'chat': instance.chat,
  'visits': instance.visits,
};

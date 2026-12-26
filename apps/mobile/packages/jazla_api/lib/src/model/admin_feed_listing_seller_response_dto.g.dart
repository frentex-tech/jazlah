// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_listing_seller_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedListingSellerResponseDto _$AdminFeedListingSellerResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedListingSellerResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const ['id', 'name', 'city', 'sellerSince', 'feedBanned'],
  );
  final val = AdminFeedListingSellerResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    city: $checkedConvert('city', (v) => v as String?),
    sellerSince: $checkedConvert(
      'sellerSince',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    feedBanned: $checkedConvert('feedBanned', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedListingSellerResponseDtoToJson(
  AdminFeedListingSellerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'city': instance.city,
  'sellerSince': instance.sellerSince?.toIso8601String(),
  'feedBanned': instance.feedBanned,
};

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_listing_seller_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedListingSellerResponseDto _$FeedListingSellerResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedListingSellerResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'city', 'sellerSince']);
  final val = FeedListingSellerResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    city: $checkedConvert('city', (v) => v as String?),
    sellerSince: $checkedConvert(
      'sellerSince',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$FeedListingSellerResponseDtoToJson(
  FeedListingSellerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'city': instance.city,
  'sellerSince': instance.sellerSince?.toIso8601String(),
};

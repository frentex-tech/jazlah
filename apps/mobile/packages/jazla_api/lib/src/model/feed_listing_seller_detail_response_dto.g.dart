// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_listing_seller_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedListingSellerDetailResponseDto _$FeedListingSellerDetailResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedListingSellerDetailResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const ['id', 'name', 'city', 'sellerSince', 'phone'],
  );
  final val = FeedListingSellerDetailResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    city: $checkedConvert('city', (v) => v as String?),
    sellerSince: $checkedConvert(
      'sellerSince',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    phone: $checkedConvert('phone', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$FeedListingSellerDetailResponseDtoToJson(
  FeedListingSellerDetailResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'city': instance.city,
  'sellerSince': instance.sellerSince?.toIso8601String(),
  'phone': instance.phone,
};

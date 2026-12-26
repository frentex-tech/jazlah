// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_listing_seller_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedListingSellerDetailResponseDto
_$AdminFeedListingSellerDetailResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminFeedListingSellerDetailResponseDto', json, (
      $checkedConvert,
    ) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'name',
          'city',
          'sellerSince',
          'feedBanned',
          'phone',
        ],
      );
      final val = AdminFeedListingSellerDetailResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String?),
        city: $checkedConvert('city', (v) => v as String?),
        sellerSince: $checkedConvert(
          'sellerSince',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        feedBanned: $checkedConvert('feedBanned', (v) => v as bool),
        phone: $checkedConvert('phone', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$AdminFeedListingSellerDetailResponseDtoToJson(
  AdminFeedListingSellerDetailResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'city': instance.city,
  'sellerSince': instance.sellerSince?.toIso8601String(),
  'feedBanned': instance.feedBanned,
  'phone': instance.phone,
};

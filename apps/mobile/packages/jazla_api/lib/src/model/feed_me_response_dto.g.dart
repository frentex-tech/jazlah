// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_me_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedMeResponseDto _$FeedMeResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FeedMeResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'sellerStatus',
          'feedBanned',
          'isSeller',
          'application',
          'listingCounts',
          'maxActiveListings',
        ],
      );
      final val = FeedMeResponseDto(
        sellerStatus: $checkedConvert(
          'sellerStatus',
          (v) => $enumDecode(
            _$FeedMeResponseDtoSellerStatusEnumEnumMap,
            v,
            unknownValue:
                FeedMeResponseDtoSellerStatusEnum.unknownDefaultOpenApi,
          ),
        ),
        feedBanned: $checkedConvert('feedBanned', (v) => v as bool),
        isSeller: $checkedConvert('isSeller', (v) => v as bool),
        application: $checkedConvert(
          'application',
          (v) => v == null
              ? null
              : FeedSellerApplicationResponseDto.fromJson(
                  v as Map<String, dynamic>,
                ),
        ),
        listingCounts: $checkedConvert(
          'listingCounts',
          (v) =>
              FeedListingCountsResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        maxActiveListings: $checkedConvert(
          'maxActiveListings',
          (v) => (v as num).toInt(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$FeedMeResponseDtoToJson(FeedMeResponseDto instance) =>
    <String, dynamic>{
      'sellerStatus':
          _$FeedMeResponseDtoSellerStatusEnumEnumMap[instance.sellerStatus]!,
      'feedBanned': instance.feedBanned,
      'isSeller': instance.isSeller,
      'application': instance.application?.toJson(),
      'listingCounts': instance.listingCounts.toJson(),
      'maxActiveListings': instance.maxActiveListings,
    };

const _$FeedMeResponseDtoSellerStatusEnumEnumMap = {
  FeedMeResponseDtoSellerStatusEnum.none: 'none',
  FeedMeResponseDtoSellerStatusEnum.pending: 'pending',
  FeedMeResponseDtoSellerStatusEnum.rejected: 'rejected',
  FeedMeResponseDtoSellerStatusEnum.approved: 'approved',
  FeedMeResponseDtoSellerStatusEnum.banned: 'banned',
  FeedMeResponseDtoSellerStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

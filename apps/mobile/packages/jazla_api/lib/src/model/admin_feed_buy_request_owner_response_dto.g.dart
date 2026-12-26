// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_buy_request_owner_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedBuyRequestOwnerResponseDto
_$AdminFeedBuyRequestOwnerResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminFeedBuyRequestOwnerResponseDto', json, (
      $checkedConvert,
    ) {
      $checkKeys(
        json,
        requiredKeys: const ['id', 'name', 'phone', 'feedBanned'],
      );
      final val = AdminFeedBuyRequestOwnerResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String?),
        phone: $checkedConvert('phone', (v) => v as String?),
        feedBanned: $checkedConvert('feedBanned', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$AdminFeedBuyRequestOwnerResponseDtoToJson(
  AdminFeedBuyRequestOwnerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
  'feedBanned': instance.feedBanned,
};

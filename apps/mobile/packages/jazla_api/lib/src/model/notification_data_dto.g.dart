// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'notification_data_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

NotificationDataDto _$NotificationDataDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('NotificationDataDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['route', 'id']);
      final val = NotificationDataDto(
        route: $checkedConvert(
          'route',
          (v) => $enumDecode(
            _$NotificationDataDtoRouteEnumEnumMap,
            v,
            unknownValue: NotificationDataDtoRouteEnum.unknownDefaultOpenApi,
          ),
        ),
        id: $checkedConvert('id', (v) => v as String),
        link: $checkedConvert(
          'link',
          (v) => v == null
              ? null
              : NotificationLinkDto.fromJson(v as Map<String, dynamic>),
        ),
        conversationId: $checkedConvert('conversationId', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$NotificationDataDtoToJson(
  NotificationDataDto instance,
) => <String, dynamic>{
  'route': _$NotificationDataDtoRouteEnumEnumMap[instance.route]!,
  'id': instance.id,
  'link': ?instance.link?.toJson(),
  'conversationId': ?instance.conversationId,
};

const _$NotificationDataDtoRouteEnumEnumMap = {
  NotificationDataDtoRouteEnum.order: 'order',
  NotificationDataDtoRouteEnum.charity: 'charity',
  NotificationDataDtoRouteEnum.campaign: 'campaign',
  NotificationDataDtoRouteEnum.occasion: 'occasion',
  NotificationDataDtoRouteEnum.feedListing: 'feed_listing',
  NotificationDataDtoRouteEnum.feedBuyRequest: 'feed_buy_request',
  NotificationDataDtoRouteEnum.feedSeller: 'feed_seller',
  NotificationDataDtoRouteEnum.feed: 'feed',
  NotificationDataDtoRouteEnum.animal: 'animal',
  NotificationDataDtoRouteEnum.visit: 'visit',
  NotificationDataDtoRouteEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

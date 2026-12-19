// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'notification_link_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

NotificationLinkDto _$NotificationLinkDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('NotificationLinkDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kind', 'id']);
      final val = NotificationLinkDto(
        kind: $checkedConvert(
          'kind',
          (v) => $enumDecode(
            _$NotificationLinkDtoKindEnumEnumMap,
            v,
            unknownValue: NotificationLinkDtoKindEnum.unknownDefaultOpenApi,
          ),
        ),
        id: $checkedConvert('id', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$NotificationLinkDtoToJson(
  NotificationLinkDto instance,
) => <String, dynamic>{
  'kind': _$NotificationLinkDtoKindEnumEnumMap[instance.kind]!,
  'id': instance.id,
};

const _$NotificationLinkDtoKindEnumEnumMap = {
  NotificationLinkDtoKindEnum.product: 'product',
  NotificationLinkDtoKindEnum.category: 'category',
  NotificationLinkDtoKindEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

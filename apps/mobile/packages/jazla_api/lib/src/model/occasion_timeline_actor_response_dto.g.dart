// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_timeline_actor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionTimelineActorResponseDto _$OccasionTimelineActorResponseDtoFromJson(
  Map<String, dynamic> json,
) =>
    $checkedCreate('OccasionTimelineActorResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['type', 'name']);
      final val = OccasionTimelineActorResponseDto(
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(
            _$OccasionActorTypeEnumMap,
            v,
            unknownValue: OccasionActorType.unknownDefaultOpenApi,
          ),
        ),
        name: $checkedConvert('name', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$OccasionTimelineActorResponseDtoToJson(
  OccasionTimelineActorResponseDto instance,
) => <String, dynamic>{
  'type': _$OccasionActorTypeEnumMap[instance.type]!,
  'name': instance.name,
};

const _$OccasionActorTypeEnumMap = {
  OccasionActorType.customer: 'customer',
  OccasionActorType.admin: 'admin',
  OccasionActorType.system: 'system',
  OccasionActorType.unknownDefaultOpenApi: 'unknown_default_open_api',
};

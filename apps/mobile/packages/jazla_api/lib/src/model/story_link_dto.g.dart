// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_link_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoryLinkDto _$StoryLinkDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('StoryLinkDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['kind', 'id']);
      final val = StoryLinkDto(
        kind: $checkedConvert(
          'kind',
          (v) => $enumDecode(
            _$StoryLinkKindEnumMap,
            v,
            unknownValue: StoryLinkKind.unknownDefaultOpenApi,
          ),
        ),
        id: $checkedConvert('id', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$StoryLinkDtoToJson(StoryLinkDto instance) =>
    <String, dynamic>{
      'kind': _$StoryLinkKindEnumMap[instance.kind]!,
      'id': instance.id,
    };

const _$StoryLinkKindEnumMap = {
  StoryLinkKind.product: 'product',
  StoryLinkKind.store: 'store',
  StoryLinkKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};

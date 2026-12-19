// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_link_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoryLinkResponseDto _$StoryLinkResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StoryLinkResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['kind', 'id']);
  final val = StoryLinkResponseDto(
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

Map<String, dynamic> _$StoryLinkResponseDtoToJson(
  StoryLinkResponseDto instance,
) => <String, dynamic>{
  'kind': _$StoryLinkKindEnumMap[instance.kind]!,
  'id': instance.id,
};

const _$StoryLinkKindEnumMap = {
  StoryLinkKind.product: 'product',
  StoryLinkKind.store: 'store',
  StoryLinkKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};

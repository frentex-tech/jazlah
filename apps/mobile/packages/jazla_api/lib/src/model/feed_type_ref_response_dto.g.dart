// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_type_ref_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedTypeRefResponseDto _$FeedTypeRefResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedTypeRefResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'code', 'name']);
  final val = FeedTypeRefResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    code: $checkedConvert('code', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$FeedTypeRefResponseDtoToJson(
  FeedTypeRefResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'code': instance.code,
  'name': instance.name.toJson(),
};

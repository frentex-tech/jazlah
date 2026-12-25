// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_type_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedTypeResponseDto _$FeedTypeResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FeedTypeResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'code', 'name', 'sortOrder']);
      final val = FeedTypeResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        code: $checkedConvert('code', (v) => v as String),
        name: $checkedConvert(
          'name',
          (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        sortOrder: $checkedConvert('sortOrder', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$FeedTypeResponseDtoToJson(
  FeedTypeResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'code': instance.code,
  'name': instance.name.toJson(),
  'sortOrder': instance.sortOrder,
};

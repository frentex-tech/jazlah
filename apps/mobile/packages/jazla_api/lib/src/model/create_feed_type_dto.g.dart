// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_feed_type_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateFeedTypeDto _$CreateFeedTypeDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateFeedTypeDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['code', 'name', 'sortOrder']);
      final val = CreateFeedTypeDto(
        code: $checkedConvert('code', (v) => v as String),
        name: $checkedConvert(
          'name',
          (v) => FeedTypeNameDto.fromJson(v as Map<String, dynamic>),
        ),
        sortOrder: $checkedConvert('sortOrder', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$CreateFeedTypeDtoToJson(CreateFeedTypeDto instance) =>
    <String, dynamic>{
      'code': instance.code,
      'name': instance.name.toJson(),
      'sortOrder': instance.sortOrder,
    };

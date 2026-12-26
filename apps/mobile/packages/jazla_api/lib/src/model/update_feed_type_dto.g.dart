// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_feed_type_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateFeedTypeDto _$UpdateFeedTypeDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateFeedTypeDto', json, ($checkedConvert) {
      final val = UpdateFeedTypeDto(
        name: $checkedConvert(
          'name',
          (v) => v == null
              ? null
              : FeedTypeNameDto.fromJson(v as Map<String, dynamic>),
        ),
        sortOrder: $checkedConvert('sortOrder', (v) => (v as num?)?.toInt()),
        isHidden: $checkedConvert('isHidden', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$UpdateFeedTypeDtoToJson(UpdateFeedTypeDto instance) =>
    <String, dynamic>{
      'name': ?instance.name?.toJson(),
      'sortOrder': ?instance.sortOrder,
      'isHidden': ?instance.isHidden,
    };

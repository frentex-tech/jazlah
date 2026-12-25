// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_type_name_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedTypeNameDto _$FeedTypeNameDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FeedTypeNameDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['ar', 'en']);
      final val = FeedTypeNameDto(
        ar: $checkedConvert('ar', (v) => v as String),
        en: $checkedConvert('en', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$FeedTypeNameDtoToJson(FeedTypeNameDto instance) =>
    <String, dynamic>{'ar': instance.ar, 'en': instance.en};
